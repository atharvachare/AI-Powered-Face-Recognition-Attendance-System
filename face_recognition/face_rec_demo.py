import cv2
import face_recognition
import os
import datetime
import requests

# CONFIGURATION
# Backend API URL (where Node.js server is running)
API_URL = "http://localhost:3000/mark-attendance"

# In a real scenario, you'd load images from a 'known_faces' folder and encode them.
# For demonstration purposes, we will mock known encodings or just simulate a detection.

# Create a sample student dictionary mapping their name to (PRN, RollNo)
# Ideally, you'd use a database or encoded file to store known faces.
students = {
    "Elon Musk": {"prn": "PRN2001", "roll_no": "201"},
    "Atharva": {"prn": "PRN2002", "roll_no": "202"},
    # Add more students here
}

# Add real encodings list here
known_face_encodings = []
known_face_names = []

def load_known_faces():
    """
    Load known faces from an 'images' directory.
    Expected format: images/Name.jpg
    """
    print("Loading known faces...")
    if not os.path.exists('images'):
        os.makedirs('images')
        print("Created 'images' directory. Please populate it with labeled face images (e.g., 'Atharva.jpg').")
        return

    for filename in os.listdir('images'):
        if filename.lower().endswith(('.jpg', '.jpeg', '.png')):
            path = os.path.join('images', filename)
            image = face_recognition.load_image_file(path)
            
            # Get the face encoding (assuming only one face per image)
            encodings = face_recognition.face_encodings(image)
            if len(encodings) > 0:
                encoding = encodings[0]
                name = os.path.splitext(filename)[0]
                
                known_face_encodings.append(encoding)
                known_face_names.append(name)
                print(f"Loaded {name}")
            else:
                print(f"⚠️ WARNING: No face detected in the image: {filename}. Please provide a clearer image.")

def mark_attendance(name):
    """
    Sends an HTTP POST request to the backend API to mark attendance.
    """
    now = datetime.datetime.now()
    date_str = now.strftime('%Y-%m-%d')
    time_str = now.strftime('%H:%M:%S')

    # Get student info. Use placeholders if not in our dictionary
    student_info = students.get(name, {"prn": f"UNKNOWN-{name}", "roll_no": "000"})

    payload = {
        "prn": student_info["prn"],
        "roll_no": student_info["roll_no"],
        "student_name": name,
        "date": date_str,
        "time": time_str,
        "status": "Present"
    }

    try:
        response = requests.post(API_URL, json=payload)
        if response.status_code == 201:
            print(f"✅ Mark Attendance Success: {name} at {time_str}")
        elif response.status_code == 409:
            pass # Already marked today
        else:
            print(f"⚠️ Failed to mark attendance for {name}: {response.text}")
    except requests.exceptions.RequestException as e:
        print(f"❌ Error connecting to server: {e}")

def main():
    load_known_faces()
    
    print("Starting video capture...")
    video_capture = cv2.VideoCapture(0)

    # Set to keep track of students already marked in THIS session
    # The database also prevents duplicates for the day, but this saves API calls.
    marked_today = set()

    while True:
        # Grab a single frame
        ret, frame = video_capture.read()
        if not ret:
            break

        # Resize frame of video to 1/4 size for faster face recognition processing
        small_frame = cv2.resize(frame, (0, 0), fx=0.25, fy=0.25)
        
        # Convert the image from BGR color (which OpenCV uses) to RGB color
        rgb_small_frame = cv2.cvtColor(small_frame, cv2.COLOR_BGR2RGB)
        
        # Find all faces and encodings in the current frame
        face_locations = face_recognition.face_locations(rgb_small_frame)
        face_encodings = face_recognition.face_encodings(rgb_small_frame, face_locations)

        for face_encoding, face_location in zip(face_encodings, face_locations):
            # See if the face is a match for the known faces
            # tolerance defaults to 0.6, we increase to 0.65 to be a bit more forgiving
            matches = face_recognition.compare_faces(known_face_encodings, face_encoding, tolerance=0.65)
            name = "Unknown"

            # Use the known face with the smallest distance to the new face
            face_distances = face_recognition.face_distance(known_face_encodings, face_encoding)
            
            if len(face_distances) > 0:
                best_match_index = face_distances.argmin()
                best_distance = face_distances[best_match_index]
                
                if matches[best_match_index]:
                    name = known_face_names[best_match_index]
                else:
                    # Print if it's struggling to recognize but slightly close
                    print(f"Face seen, but distance ({best_distance:.3f}) is too high for a match. Nearest was {known_face_names[best_match_index]}.")

            # Scale back up face locations since the frame we detected in was scaled to 1/4 size
            top, right, bottom, left = face_location
            top *= 4
            right *= 4
            bottom *= 4
            left *= 4

            # Draw a box around the face
            color = (0, 255, 0) if name != "Unknown" else (0, 0, 255)
            cv2.rectangle(frame, (left, top), (right, bottom), color, 2)

            # Draw a label with a name below the face
            cv2.rectangle(frame, (left, bottom - 35), (right, bottom), color, cv2.FILLED)
            font = cv2.FONT_HERSHEY_DUPLEX
            cv2.putText(frame, name, (left + 6, bottom - 6), font, 0.7, (255, 255, 255), 1)

            # Insert attendance if known face
            if name != "Unknown" and name not in marked_today:
                mark_attendance(name)
                marked_today.add(name)

        # Display the resulting image
        cv2.imshow('Video', frame)

        # Hit 'q' on the keyboard to quit!
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

    # Release handle to the webcam
    video_capture.release()
    cv2.destroyAllWindows()

if __name__ == "__main__":
    main()
