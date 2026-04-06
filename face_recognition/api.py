from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import face_recognition
import numpy as np
import cv2
import os
from PIL import Image, ImageOps

app = Flask(__name__)
CORS(app)

known_face_encodings = []
known_face_names = []

def load_known_faces():
    global known_face_encodings, known_face_names
    print("Initializing ML Model Core...")
    known_face_encodings = []
    known_face_names = []
    
    if not os.path.exists('images'):
        os.makedirs('images')
        print("Created 'images' directory. Please populate it with labeled face images.")
        return

    for filename in os.listdir('images'):
        if filename.lower().endswith(('.jpg', '.jpeg', '.png')):
            path = os.path.join('images', filename)
            try:
                # Load with PIL to fix EXIF rotation (iPhone photos etc)
                pil_image = Image.open(path)
                pil_image = ImageOps.exif_transpose(pil_image)
                
                # Downscale if the image is huge (e.g. >1000px wide) to help HOG detector
                if pil_image.width > 1000:
                    ratio = 1000.0 / pil_image.width
                    pil_image = pil_image.resize((1000, int(pil_image.height * ratio)))
                
                # Convert back to numpy array for face_recognition
                image = np.array(pil_image.convert('RGB'))
                
                encodings = face_recognition.face_encodings(image)
                if len(encodings) > 0:
                    encoding = encodings[0]
                    # Always store name as lowercase to match the database
                    name = os.path.splitext(filename)[0].lower().strip()
                    
                    known_face_encodings.append(encoding)
                    known_face_names.append(name)
                    print(f"Loaded Identity: {name}")
                else:
                    print(f"⚠️ WARNING: No face detected in the image: {filename}. Please provide a clearer image.")
            except Exception as e:
                print(f"❌ Error loading {filename}: {e}")

# Load faces on boot
load_known_faces()

@app.route('/get-image/<name>', methods=['GET'])
def get_image(name):
    # Search for the student's name with common extensions to handle any upload format
    for ext in ['.jpg', '.jpeg', '.png', '.JPG', '.JPEG', '.PNG']:
        filename = f"{name}{ext}"
        full_path = os.path.join('images', filename)
        if os.path.exists(full_path):
            # Explicitly set MIME type and enable CORS for the image response
            response = send_from_directory('images', filename)
            response.headers.add('Access-Control-Allow-Origin', '*')
            return response
    
    return jsonify({"error": "Image not found"}), 404

@app.route('/reload-faces', methods=['GET'])
def reload_faces():
    load_known_faces()
    return jsonify({"message": f"Successfully reloaded {len(known_face_names)} faces."})

@app.route('/upload-face', methods=['POST'])
def upload_face():
    if 'image' not in request.files or 'name' not in request.form:
        return jsonify({"error": "Missing image or name"}), 400
    
    file = request.files['image']
    name = request.form['name'].strip().lower()
    
    if not name:
        return jsonify({"error": "Name cannot be empty"}), 400

    if not os.path.exists('images'):
        os.makedirs('images')

    filename = f"{name}.jpg"
    path = os.path.join('images', filename)
    file.save(path)
    
    # Reload faces to include the new one
    load_known_faces()
    
    return jsonify({"message": f"Face for {name} uploaded and model reloaded."})

@app.route('/recognize', methods=['POST'])
def recognize():
    if 'image' not in request.files:
        return jsonify({"error": "No image file provided"}), 400

    file = request.files['image']
    
    # Read the image via OpenCV and NumPy directly from memory
    file_bytes = np.frombuffer(file.read(), np.uint8)
    img = cv2.imdecode(file_bytes, cv2.IMREAD_COLOR)

    if img is None:
        return jsonify({"error": "Invalid image file"}), 400

    # Remove downscaling for group photos - keep 100% detail
    # small_frame = cv2.resize(img, (0, 0), fx=0.5, fy=0.5)
    
    # Convert BGR (OpenCV) to RGB (face_recognition)
    rgb_frame = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

    # Use 'cnn' model for absolute maximum accuracy in group photos
    # This is the "Gold Standard" for finding small/tilted faces in crowds
    print(f"DEBUG: Processing group photo with Deep Learning (CNN) detector... this will take 15-30s", flush=True)
    
    # We use upsample=0 with CNN as it's already very powerful and memory-intensive
    face_locations = face_recognition.face_locations(rgb_frame, number_of_times_to_upsample=0, model="cnn")
    
    face_encodings = face_recognition.face_encodings(rgb_frame, face_locations)

    if len(known_face_encodings) == 0:
        return jsonify({"error": "No known faces loaded! Please fix the images in the 'images' folder."}), 400

    recognized_names = []

    # Relax tolerance even further to 0.58 for professional group recognition
    for face_encoding in face_encodings:
        face_distances = face_recognition.face_distance(known_face_encodings, face_encoding)
        if len(face_distances) > 0:
            best_match_index = face_distances.argmin()
            best_distance = face_distances[best_match_index]
            best_name = known_face_names[best_match_index]
            
            print(f"DEBUG: Distance for {best_name} is {best_distance:.3f}", flush=True)
            
            # 0.58 is the "sweet spot" for group photos
            if best_distance < 0.58:
                name = best_name
            else:
                name = "Unknown"
        
        if name != "Unknown":
            display_name = name.title() if name.islower() else name
            recognized_names.append({
                "name": display_name,
                "raw_name": name.lower()
            })

    # Return exactly who was detected
    return jsonify({"recognized": recognized_names})

if __name__ == '__main__':
    print("Flask ML Engine Started on Port 5050!")
    app.run(host='0.0.0.0', port=5050)
