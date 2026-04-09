    // ============ СИЗДИН FIREBASE КОНФИГУРАЦИЯҢЫЗ ============
    // Төмөндөгү маалыматтарды Firebase консолунан көчүрүп, төмөнкү кастардын ичине чаптаңыз
    const firebaseConfig = {
        apiKey: "СИЗДИН_API_KEY",
        authDomain: "СИЗДИН_AUTH_DOMAIN",
        databaseURL: "СИЗДИН_DATABASE_URL",
        projectId: "СИЗДИН_PROJECT_ID",
        storageBucket: "СИЗДИН_STORAGE_BUCKET",
        messagingSenderId: "СИЗДИН_MESSAGING_SENDER_ID",
        appId: "СИЗДИН_APP_ID"
    };
    // =======================================================

    let database;
    let currentLessonId = localStorage.getItem('currentLessonId') || 'lesson_' + Date.now();
    let students = [];

    // Firebase инициализациясы
    function initFirebase() {
        try {
            const app = firebase.initializeApp(firebaseConfig);
            database = firebase.database();
            console.log("Firebase инициализацияланды");

            // Маалыматты реалдык убакытта угуу
            const ref = database.ref(`lessons/${currentLessonId}/students`);
            ref.on('value', (snapshot) => {
                const data = snapshot.val();
                students = data ? Object.values(data) : [];
                updateStudentList();
                console.log("Маалымат жаңырды:", students.length, "студент");
            });
        } catch(e) {
            console.error("Firebase катасы:", e);
            alert("Firebase туташуу катасы! Конфигурацияны туура жазып, интернетти текшериңиз.");
        }
    }

    // Студентти кошуу
    function addStudent(student) {
        if (!database) return false;
        const ref = database.ref(`lessons/${currentLessonId}/students`);
        ref.push(student);
        return true;
    }

    // Бардык студенттерди тазалоо
    function clearAllFromFirebase() {
        if (!database) return;
        database.ref(`lessons/${currentLessonId}/students`).remove();
    }

    // Жаңы сабак (ID жаңыртылат, бардык студенттер өчөт)
    function startNewLesson() {
        if (confirm('Жаңы сабак баштасаңыз, мурунку тизме өчүрүлөт. Улантасызбы?')) {
            currentLessonId = 'lesson_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
            localStorage.setItem('currentLessonId', currentLessonId);
            if (database) {
                database.ref(`lessons/${currentLessonId}/students`).remove();
            }
            students = [];
            updateStudentList();
            generateQRCode();
            alert('✅ Жаңы сабак башталды! Жаңы QR кодду басып чыгарып эшикке илиңиз.');
        }
    }

    // Студенттер тизмесин экранга чыгаруу
    function updateStudentList() {
        const container = document.getElementById('studentsList');
        const countSpan = document.getElementById('count');
        if (!container) return;

        if (students.length === 0) {
            container.innerHTML = '<div style="text-align:center; padding:40px; color:#6c757d;">📭 Азырынча студент келген жок</div>';
            if (countSpan) countSpan.innerText = '0';
            return;
        }

        let html = '';
        students.forEach((s, idx) => {
            html += `
                <div class="student-card">
                    <div>
                        <span style="background:#2a5298; color:white; width:28px; height:28px; display:inline-flex; align-items:center; justify-content:center; border-radius:30px; margin-right:12px;">${idx+1}</span>
                        <span class="student-name">${escapeHtml(s.name)}</span>
                        ${s.group ? `<span style="background:#e2e8f0; padding:2px 12px; border-radius:30px; font-size:12px; margin-left:10px;">${escapeHtml(s.group)}</span>` : ''}
                        <div class="student-time">⏰ ${s.time}</div>
                    </div>
                    <button onclick="deleteStudentLocally(${idx})" style="background:#c52828; padding:6px 12px;">Өчүрүү</button>
                </div>
            `;
        });
        container.innerHTML = html;
        if (countSpan) countSpan.innerText = students.length;
    }

    // Студентти өчүрүү (Firebase'тен)
    function deleteStudentLocally(index) {
        if (!database) return;
        const ref = database.ref(`lessons/${currentLessonId}/students`);
        ref.once('value', (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const keys = Object.keys(data);
                if (keys[index]) {
                    database.ref(`lessons/${currentLessonId}/students/${keys[index]}`).remove();
                }
            }
        });
    }

    function escapeHtml(str) {
        if (!str) return '';
        return str.replace(/[&<>]/g, function(m) {
            if (m === '&') return '&amp;';
            if (m === '<') return '&lt;';
            if (m === '>') return '&gt;';
            return m;
        });
    }

    // QR код үчүн студенттик шилтемени түзүү
    function getStudentUrl() {
        const base = window.location.href.split('?')[0];
        return `${base}?student=true&lesson=${currentLessonId}`;
    }

    // QR кодду түзүү
    function generateQRCode() {
        const qrDiv = document.getElementById('qrcode');
        if (!qrDiv) return;
        qrDiv.innerHTML = '';
        new QRCode(qrDiv, { text: getStudentUrl(), width: 230, height: 230 });
    }

    // QR кодду басып чыгаруу
    function printQR() {
        const qr = document.getElementById('qrcode').innerHTML;
        if (!qr) { alert('QR код түзүлө элек.'); return; }
        const w = window.open('', '_blank', 'width=600,height=700');
        w.document.write(`
            <html><head><title>QR код</title><style>body{text-align:center;font-family:Arial;padding:40px;}</style></head>
            <body><h2>📚 Сабакка каттоо</h2><p>QR кодду сканерлеп, аты-жөнүңүздү жазыңыз</p><div style="margin:30px auto;">${qr}</div><p>Сабакка кирериңиз менен сканерлеңиз</p></body></html>
        `);
        w.print();
        w.close();
    }

    // Студент тараптан каттоо
    function registerStudent() {
        const name = document.getElementById('studentName').value.trim();
        const group = document.getElementById('studentGroup').value.trim();
        if (!name) {
            showMessage('❌ Аты-жөнүңүздү жазыңыз!', 'error');
            return;
        }
        if (students.some(s => s.name.toLowerCase() === name.toLowerCase())) {
            showMessage('⚠️ Сиз буга чейин катталгансыз!', 'error');
            return;
        }
        const newStudent = {
            name: name,
            group: group,
            time: new Date().toLocaleString('ky-KG'),
            timestamp: Date.now()
        };
        if (addStudent(newStudent)) {
            showMessage(`✅ ${name}, сиз ийгиликтүү катталдыңыз!`, 'success');
            document.getElementById('studentName').value = '';
            document.getElementById('studentGroup').value = '';
        } else {
            showMessage('❌ Каттоо иштебей калды. Интернетти текшериңиз.', 'error');
        }
    }

    function showMessage(msg, type) {
        const div = document.getElementById('studentMessage');
        if (!div) return;
        div.innerHTML = `<div class="${type}">${msg}</div>`;
        setTimeout(() => div.innerHTML = '', 3000);
    }

    // Excel файлга чыгаруу
    function exportToExcel() {
        if (students.length === 0) { alert('Келген студент жок!'); return; }
        let csv = "№,Аты-жөнү,Классы,Келген убактысы\n";
        students.forEach((s, i) => {
            csv += `${i+1},"${s.name}","${s.group || '-'}",${s.time}\n`;
        });
        const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        const now = new Date();
        link.download = `kelgen_studentter_${now.getFullYear()}-${now.getMonth()+1}-${now.getDate()}.csv`;
        link.click();
        URL.revokeObjectURL(link.href);
        alert('✅ Excel файл даяр!');
    }

    // Бардык студенттерди тазалоо
    function clearAll() {
        if (confirm('БАРДЫК студенттерди тазалоо? Бул кайтарылгыс аракет.')) {
            clearAllFromFirebase();
            alert('✅ Баары тазаланды!');
        }
    }

    // Режимди которуу (мугалим / студент)
    function toggleMode() {
        const teacher = document.getElementById('teacherPanel');
        const student = document.getElementById('studentPanel');
        const btn = document.getElementById('modeBtn');
        const isTeacher = teacher.classList.contains('hidden');
        if (isTeacher) {
            teacher.classList.remove('hidden');
            student.classList.add('hidden');
            btn.innerHTML = '👨‍🎓 Студент режими';
            generateQRCode();
        } else {
            teacher.classList.add('hidden');
            student.classList.remove('hidden');
            btn.innerHTML = '👨‍🏫 Мугалим режими';
        }
    }

    // URL параметрлерин текшерүү (студент режимин автоматтык ачуу)
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('student') === 'true') {
        document.getElementById('teacherPanel').classList.add('hidden');
        document.getElementById('studentPanel').classList.remove('hidden');
        document.getElementById('modeBtn').innerHTML = '👨‍🏫 Мугалим режими';
        const lesson = urlParams.get('lesson');
        if (lesson) {
            currentLessonId = lesson;
            localStorage.setItem('currentLessonId', currentLessonId);
        }
    } else {
        generateQRCode();
    }

    // Ишке киргизүү
    initFirebase();