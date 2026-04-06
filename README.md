# 📸 Smart Attend: AI-Powered Face Recognition Attendance System

[![Python](https://img.shields.io/badge/Python-3.8%2B-blue?logo=python&logoColor=white)](https://python.org)
[![Node.js](https://img.shields.io/badge/Node.js-14%2B-green?logo=node.js&logoColor=white)](https://nodejs.org)
[![Machine Learning](https://img.shields.io/badge/Machine%20Learning-Face%20Recognition-orange?logo=deeplearning.ai&logoColor=white)](https://github.com/ageitgey/face_recognition)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

**Smart Attend** is a next-generation attendance management solution that replaces traditional manual tracking with cutting-edge **Machine Learning** technology. By leveraging deep learning algorithms for real-time face identification, it provides a seamless, fraud-proof experience for both teachers and students.

---

## 🚀 Key Features

- **🧠 Advanced ML Engine**: Built on the `face-recognition` library with a **99.38% accuracy** on the LFW benchmark.
- **⚡ Real-Time Detection**: Lightning-fast face detection and identification via webcam or static image uploads.
- **📊 Interactive Dashboard**: A premium, glassmorphic UI for teachers to monitor attendance logs in real-time.
- **📁 Smart Bulk Registration**: Effortlessly register hundreds of students at once via CSV templates.
- **📥 Instant Export**: Download attendance reports instantly for records and compliance.
- **🛡️ Secure & Reliable**: Local SQLite database for robust data management and privacy.

---

## 🛠️ Tech Stack & Architecture

### **The Brain (Machine Learning Service)**
- **Language**: Python 🐍
- **Core Library**: `face-recognition` (Dlib-based Deep Learning model)
- **Image Processing**: OpenCV
- **API Framework**: Flask
- **Communication**: RESTful API with Flask-CORS

### **The Backbone (Backend Server)**
- **Runtime**: Node.js
- **Database**: SQLite (via `sqlite3` for high-performance local storage)
- **Server Framework**: Express.js

### **The Interface (Frontend)**
- **Architecture**: Modern HTML5/CSS3/JavaScript
- **Design System**: Glassmorphism with dynamic animations and fully responsive layouts.

---

## 🏗️ Project Structure

```text
├── 📂 face_recognition    # 🧠 ML Microservice (Python + Flask)
│   ├── 📁 images          # 🖼️ Training dataset (Known Faces)
│   ├── api.py             # 🔗 Flask API for recognition
│   └── requirements.txt   # 📦 Python dependencies
├── 📂 backend             # ⚙️ Node.js Server & Database
│   ├── database.js        # 🗄️ SQLite Configuration
│   ├── server.js          # 🚀 Main Express server
│   └── students_template.csv # 📄 Bulk upload template
└── 📂 frontend            # 💻 User Dashboard
    ├── index.html         # 🏠 Main UI
    └── 📁 js/css          # 🎨 Styles & Logic
```

---

## 🏁 Getting Started

### 1️⃣ Clone & Prepare
```bash
git clone https://github.com/atharvachare/attendance-system-Ml-.git
cd "Attendance system"
```

### 2️⃣ Start the ML Service
```bash
cd face_recognition
pip install -r requirements.txt
python api.py
```

### 3️⃣ Launch the Backend
```bash
cd ../backend
npm install
node server.js
```

### 4️⃣ Open the Dashboard
Simply open `frontend/index.html` in your favorite browser! 🌍

---

## 🤝 Contributing
Contributions are what make the open-source community such an amazing place! If you have suggestions or improvements:
1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📜 License
Distributed under the MIT License. See `LICENSE` for more information.

---

<p align="center">
  Built with ❤️ by <b>Atharva Achare</b>
  <br>
  <i>Empowering education through Machine Learning.</i>
</p>
