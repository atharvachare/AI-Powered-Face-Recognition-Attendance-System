document.addEventListener('DOMContentLoaded', () => {
    // Set today's date as default
    const nowLocal = new Date();
    const today = new Date(nowLocal.getTime() - nowLocal.getTimezoneOffset() * 60000).toISOString().split('T')[0];
    const datePicker = document.getElementById('datePicker');
    datePicker.value = today;

    // Elements
    const fetchBtn = document.getElementById('fetchBtn');
    const exportExcelBtn = document.getElementById('exportExcelBtn');
    const exportPdfBtn = document.getElementById('exportPdfBtn');
    const loadingIndicator = document.getElementById('loadingIndicator');
    const emptyState = document.getElementById('emptyState');
    const attendanceTable = document.getElementById('attendanceTable');
    const attendanceTbody = document.getElementById('attendanceTbody');
    const totalPresentEl = document.getElementById('totalPresent');
    const totalAbsentEl = document.getElementById('totalAbsent');
    const currentDateDisplay = document.getElementById('currentDateDisplay');
    const tableSection = document.getElementById('tableSection');

    // ML Modal Elements
    const takeAttendanceBtn = document.getElementById('takeAttendanceBtn');
    const attendanceModal = document.getElementById('attendanceModal');
    const closeModalBtn = document.getElementById('closeModalBtn');
    
    // Tabs elements
    const tabUpload = document.getElementById('tabUpload');
    const tabLive = document.getElementById('tabLive');
    const uploadSection = document.getElementById('uploadSection');
    const liveSection = document.getElementById('liveSection');
    
    // Upload Elements
    const dropZone = document.getElementById('dropZone');
    const imageInput = document.getElementById('imageInput');
    const imagePreview = document.getElementById('imagePreview');
    const processUploadBtn = document.getElementById('processUploadBtn');
    
    // Live Cam Elements
    const webcamVideo = document.getElementById('webcamVideo');
    const webcamCanvas = document.getElementById('webcamCanvas');
    const captureBtn = document.getElementById('captureBtn');
    
    const mlLoading = document.getElementById('mlLoading');
    const mlLoadingText = document.getElementById('mlLoadingText');

    // Registration Modal Elements
    const registerStudentBtn = document.getElementById('registerStudentBtn');
    const registrationModal = document.getElementById('registrationModal');
    const closeRegModalBtn = document.getElementById('closeRegModalBtn');
    const registrationForm = document.getElementById('registrationForm');
    const regImageInput = document.getElementById('regImageInput');
    const regImagePreview = document.getElementById('regImagePreview');
    const regDropZone = document.getElementById('regDropZone');
    const regStatus = document.getElementById('regStatus');
    const regStatusText = document.getElementById('regStatusText');

    // Student List Elements
    const studentListBtn = document.getElementById('studentListBtn');
    const studentListModal = document.getElementById('studentListModal');
    const closeStudentListBtn = document.getElementById('closeStudentListBtn');
    const studentListGrid = document.getElementById('studentListGrid');
    const studentListLoading = document.getElementById('studentListLoading');
    const studentListEmpty = document.getElementById('studentListEmpty');

    let currentStream = null;

    // State
    let currentData = [];

    // --- FETCH ATTENDANCE --- //
    const fetchAttendance = async () => {
        const selectedDate = datePicker.value;
        if (!selectedDate) {
            alert("Please select a date first.");
            return;
        }

        currentDateDisplay.textContent = `Date: ${selectedDate}`;
        attendanceTable.classList.add('hidden');
        emptyState.classList.add('hidden');
        loadingIndicator.classList.remove('hidden');

        try {
            const response = await fetch(`http://localhost:3000/get-attendance?date=${selectedDate}`);
            if (!response.ok) throw new Error("Failed to fetch data.");
            
            const data = await response.json();
            currentData = data.attendance || [];
            
            loadingIndicator.classList.add('hidden');
            
            if (currentData.length === 0) {
                emptyState.classList.remove('hidden');
                totalPresentEl.textContent = '0';
                totalAbsentEl.textContent = '0';
            } else {
                renderTable(currentData);
                attendanceTable.classList.remove('hidden');
            }
        } catch (error) {
            console.error("Error:", error);
            alert("Error connecting to server. Is the Node.js backend running?");
            loadingIndicator.classList.add('hidden');
            emptyState.classList.remove('hidden');
        }
    };

    fetchBtn.addEventListener('click', fetchAttendance);

    function renderTable(data) {
        attendanceTbody.innerHTML = '';
        let presentCount = 0;
        let absentCount = 0;

        data.forEach(record => {
            const tr = document.createElement('tr');
            let statusClass = record.status.toLowerCase() === 'present' ? 'status-present' : 'status-absent';
            if(statusClass === 'status-present') presentCount++; else absentCount++;

            tr.innerHTML = `
                <td>${record.roll_no}</td>
                <td>${record.prn}</td>
                <td>${record.student_name}</td>
                <td>${record.date}</td>
                <td>${record.time}</td>
                <td><span class="status-badge ${statusClass}">${record.status}</span></td>
            `;
            attendanceTbody.appendChild(tr);
        });

        totalPresentEl.textContent = presentCount;
        totalAbsentEl.textContent = absentCount;
    }

    // --- ML MODAL LOGIC --- //
    const openModal = () => {
        attendanceModal.classList.remove('hidden');
    };

    const closeModal = () => {
        attendanceModal.classList.add('hidden');
        stopWebcam();
        resetUploads();
    };

    takeAttendanceBtn.addEventListener('click', openModal);
    closeModalBtn.addEventListener('click', closeModal);

    // --- REGISTRATION MODAL LOGIC --- //
    const openRegModal = () => {
        registrationModal.classList.remove('hidden');
    };

    const closeRegModal = () => {
        registrationModal.classList.add('hidden');
        resetRegForm();
    };

    registerStudentBtn.addEventListener('click', openRegModal);
    closeRegModalBtn.addEventListener('click', closeRegModal);

    function resetRegForm() {
        registrationForm.reset();
        regImagePreview.classList.add('hidden');
        regDropZone.classList.remove('hidden');
        regStatus.classList.add('hidden');
    }

    regDropZone.addEventListener('click', () => regImageInput.click());
    regImageInput.addEventListener('change', (e) => {
        if(e.target.files.length) {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onload = (e) => {
                regImagePreview.src = e.target.result;
                regImagePreview.classList.remove('hidden');
                regDropZone.classList.add('hidden');
            };
            reader.readAsDataURL(file);
        }
    });

    registrationForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('regName').value;
        const roll = document.getElementById('regRoll').value;
        const prn = document.getElementById('regPRN').value;
        const image = regImageInput.files[0];

        if(!image) { alert("Please select an image."); return; }

        regStatus.classList.remove('hidden');
        regStatusText.textContent = "Uploading image...";

        try {
            // 1. Upload to Python API
            const faceData = new FormData();
            faceData.append('image', image);
            faceData.append('name', name);

            const faceRes = await fetch('http://localhost:5050/upload-face', {
                method: 'POST',
                body: faceData
            });

            if(!faceRes.ok) throw new Error("Failed to upload face to ML engine.");

            regStatusText.textContent = "Storing student details...";

            // 2. Upload to Node Backend
            const studentRes = await fetch('http://localhost:3000/add-student', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prn, roll_no: roll, name })
            });

            if(!studentRes.ok) {
                const err = await studentRes.json();
                throw new Error(err.error || "Failed to store student details.");
            }

            alert("✅ Student registered successfully!");
            closeRegModal();
        } catch (error) {
            console.error("Reg Error:", error);
            alert("Registration Failed: " + error.message);
        } finally {
            regStatus.classList.add('hidden');
        }
    });

    // --- STUDENT LIST MODAL LOGIC --- //
    const openStudentListModal = async () => {
        studentListModal.classList.remove('hidden');
        await fetchStudentList();
    };

    const closeStudentListModal = () => {
        studentListModal.classList.add('hidden');
    };

    studentListBtn.addEventListener('click', openStudentListModal);
    closeStudentListBtn.addEventListener('click', closeStudentListModal);

    async function fetchStudentList() {
        studentListGrid.classList.add('hidden');
        studentListEmpty.classList.add('hidden');
        studentListLoading.classList.remove('hidden');

        try {
            const response = await fetch('http://localhost:3000/get-students');
            if (!response.ok) throw new Error("Failed to fetch students.");
            
            const data = await response.json();
            const students = data.students || [];
            
            studentListLoading.classList.add('hidden');
            
            if (students.length === 0) {
                studentListEmpty.classList.remove('hidden');
            } else {
                renderStudentGrid(students);
                studentListGrid.classList.remove('hidden');
            }
        } catch (error) {
            console.error("Error fetching students:", error);
            alert("Error loading student list.");
            studentListLoading.classList.add('hidden');
        }
    }

    function renderStudentGrid(students) {
        studentListGrid.innerHTML = '';
        students.forEach(student => {
            const card = document.createElement('div');
            card.className = 'student-card';
            
            // Image source from ML Engine (filename matches student name)
            // We now send just the name, and the server finds the right extension
            const photoUrl = `http://localhost:5050/get-image/${student.name.toLowerCase()}`;
            
            card.innerHTML = `
                <div class="student-photo-circle">
                    <img src="${photoUrl}" alt="${student.name}" onerror="this.src='https://cdn-icons-png.flaticon.com/512/3135/3135715.png'">
                </div>
                <h3>${student.name}</h3>
                <p>Roll No: ${student.roll_no}</p>
                <div class="detail-badge">PRN: ${student.prn}</div>
            `;
            studentListGrid.appendChild(card);
        });
    }

    // Tab Switching
    tabUpload.addEventListener('click', () => {
        tabUpload.classList.add('active');
        tabLive.classList.remove('active');
        uploadSection.classList.add('active');
        uploadSection.classList.remove('hidden');
        liveSection.classList.remove('active');
        liveSection.classList.add('hidden');
        stopWebcam();
    });

    tabLive.addEventListener('click', () => {
        tabLive.classList.add('active');
        tabUpload.classList.remove('active');
        liveSection.classList.add('active');
        liveSection.classList.remove('hidden');
        uploadSection.classList.remove('active');
        uploadSection.classList.add('hidden');
        startWebcam();
    });

    // --- UPLOAD LOGIC --- //
    let selectedFile = null;

    dropZone.addEventListener('click', () => imageInput.click());
    
    imageInput.addEventListener('change', (e) => {
        if(e.target.files.length) {
            selectedFile = e.target.files[0];
            showPreview(selectedFile);
        }
    });

    function showPreview(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.src = e.target.result;
            imagePreview.classList.remove('hidden');
            dropZone.classList.add('hidden');
            processUploadBtn.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    }

    function resetUploads() {
        selectedFile = null;
        imageInput.value = '';
        imagePreview.classList.add('hidden');
        dropZone.classList.remove('hidden');
        processUploadBtn.classList.add('hidden');
        mlLoading.classList.add('hidden');
    }

    // Process Upload Image via Python API
    processUploadBtn.addEventListener('click', async () => {
        if(!selectedFile) return;
        mlLoading.classList.remove('hidden');
        processUploadBtn.disabled = true;
        
        const formData = new FormData();
        formData.append('image', selectedFile);

        await processFaceRecognition(formData);
        
        processUploadBtn.disabled = false;
        mlLoading.classList.add('hidden');
    });

    // --- WEBCAM LOGIC --- //
    async function startWebcam() {
        try {
            currentStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }});
            webcamVideo.srcObject = currentStream;
        } catch (err) {
            console.error("Webcam Error:", err);
            alert("Could not access webcam. Please allow permissions.");
        }
    }

    function stopWebcam() {
        if(currentStream) {
            currentStream.getTracks().forEach(track => track.stop());
            currentStream = null;
        }
    }

    // Capture Frame and Send to Python API
    captureBtn.addEventListener('click', async () => {
        if(!currentStream) return;
        
        mlLoading.classList.remove('hidden');
        captureBtn.disabled = true;

        webcamCanvas.width = webcamVideo.videoWidth;
        webcamCanvas.height = webcamVideo.videoHeight;
        webcamCanvas.getContext('2d').drawImage(webcamVideo, 0, 0);

        // Convert canvas to Blob
        webcamCanvas.toBlob(async (blob) => {
            const formData = new FormData();
            // Append as a file named webcam.jpg
            formData.append('image', blob, 'webcam.jpg');
            
            await processFaceRecognition(formData);

            captureBtn.disabled = false;
            mlLoading.classList.add('hidden');
        }, 'image/jpeg', 0.95);
    });

    // --- SHARED ML PROCESSING --- //
    async function processFaceRecognition(formData) {
        try {
            // 1. Send to Python Flask Server
            const mlResponse = await fetch('http://localhost:5050/recognize', {
                method: 'POST',
                body: formData
            });

            if(!mlResponse.ok) {
                const errorData = await mlResponse.json();
                alert("ML Engine Error: " + (errorData.error || "Unknown Error"));
                throw new Error("Flask Server Error");
            }
            const result = await mlResponse.json();

            if(!result.recognized || result.recognized.length === 0) {
                alert("No known faces recognized. Try again.");
                return;
            }

            // 2. Fetch latest student data from DB for mapping
            const studentsRes = await fetch('http://localhost:3000/get-students');
            const studentsData = await studentsRes.json();
            const studentMap = {};
            studentsData.students.forEach(s => {
                studentMap[s.name.toLowerCase()] = s;
            });

            // 3. We have identities. Mark their attendance in Node API.
            let successNames = [];
            let duplicateNames = [];
            let unknownNames = [];
            
            for(let identity of result.recognized) {
                const studentInfo = studentMap[identity.raw_name];
                
                if(studentInfo) {
                    const dbRes = await markAttendanceInDB({
                        name: studentInfo.name,
                        prn: studentInfo.prn,
                        roll_no: studentInfo.roll_no
                    });
                    
                    if(dbRes.ok) {
                        successNames.push(studentInfo.name);
                    } else if(dbRes.status === 409) {
                        duplicateNames.push(studentInfo.name);
                    }
                } else {
                    unknownNames.push(identity.name);
                }
            }

            if(successNames.length > 0) {
                alert(`✅ Successfully marked attendance for: ${successNames.join(', ')}`);
                fetchAttendance();
                closeModal();
            } else if (duplicateNames.length > 0) {
                alert(`ℹ️ Attendance already marked for today: ${duplicateNames.join(', ')}`);
                fetchAttendance();
                closeModal();
            } else if (unknownNames.length > 0) {
                alert(`⚠️ Recognized "${unknownNames.join(', ')}" but they are not registered in the database.`);
            } else {
                alert("Faces were found, but they were Unknown to the system.");
            }

        } catch(error) {
            console.error("ML Processing Err:", error);
            alert("Error running Face Recognition. Make sure the Python Flask API is running on port 5050.");
        }
    }

    async function markAttendanceInDB(identity) {
        const now = new Date();
        const dateStr = datePicker.value || new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];
        const timeStr = now.toLocaleTimeString('en-US', {hour12: false});

        return await fetch('http://localhost:3000/mark-attendance', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                prn: identity.prn,
                roll_no: identity.roll_no,
                student_name: identity.name,
                date: dateStr,
                time: timeStr,
                status: 'Present'
            })
        });
    }

    // --- EXPORTS --- //
    exportExcelBtn.addEventListener('click', () => {
        if (currentData.length === 0) { alert("No data to export!"); return; }
        const exportData = currentData.map(({id, ...rest}) => rest);
        const worksheet = XLSX.utils.json_to_sheet(exportData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Attendance");
        XLSX.writeFile(workbook, `Attendance_${datePicker.value}.xlsx`);
    });

    exportPdfBtn.addEventListener('click', () => {
        if (currentData.length === 0) { alert("No data to export!"); return; }
        const opt = {
            margin: 1,
            filename: `Attendance_${datePicker.value}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
        };
        html2pdf().set(opt).from(tableSection).save();
    });
});
