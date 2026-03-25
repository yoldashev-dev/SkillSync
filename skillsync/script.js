document.addEventListener('DOMContentLoaded', () => {
    const counterElement = document.getElementById('live-counter');

    if (counterElement) {
        let currentUsers = 1200;

        setInterval(() => {
            // Fluctuate between -5 and +8
            const change = Math.floor(Math.random() * 14) - 5;
            currentUsers += change;

            // Keep bounds
            if (currentUsers < 1100) currentUsers = 1100;
            if (currentUsers > 1500) currentUsers = 1500;

            // Format number with comma
            const formatted = currentUsers.toLocaleString('en-US');

            // Update DOM with simple animation
            counterElement.style.opacity = 0;
            setTimeout(() => {
                counterElement.textContent = formatted;
                counterElement.style.opacity = 1;
            }, 300);

        }, Math.random() * 4000 + 3000);
    }
});

// --- Backend & Modal Logic ---

// Настройка API (замените URL на свой из Mokky.dev, например 'https://1a2b3c4d.mokky.dev')
const MOKKY_API_URL = 'https://81414003543d6aa1.mokky.dev'; // Если пусто, используем localStorage для симуляции

let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;

function setCurrentUser(user) {
    currentUser = user;
    if (user) {
        localStorage.setItem('currentUser', JSON.stringify(user));
    } else {
        localStorage.removeItem('currentUser');
    }
}

const openAuthBtn = document.getElementById('open-auth-btn');
// Попытка авто-входа:
if (currentUser) {
    setTimeout(() => updateProfileUI(), 0);
}
const footerRegisterBtn = document.getElementById('footer-register-btn');
const openProfileBtn = document.getElementById('open-profile-btn');
const authModal = document.getElementById('auth-modal');
const profileModal = document.getElementById('profile-modal');
const matchOverlay = document.getElementById('match-overlay');
const closeBtns = document.querySelectorAll('.close-modal');
const tabBtns = document.querySelectorAll('.tab-btn');
const authForms = document.querySelectorAll('.auth-form');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const logoutBtn = document.getElementById('logout-btn');
const findTeamBtn = document.getElementById('find-team-btn');

function openModal(modal) {
    if (modal) modal.classList.add('active');
}
function closeModal(modal) {
    if (modal) modal.classList.remove('active');
}

if (openAuthBtn) openAuthBtn.addEventListener('click', () => {
    switchTab('login');
    openModal(authModal);
});
if (footerRegisterBtn) footerRegisterBtn.addEventListener('click', () => {
    switchTab('register');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    openModal(authModal);
});
if (openProfileBtn) openProfileBtn.addEventListener('click', () => openModal(profileModal));

closeBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        closeModal(e.target.closest('.modal-overlay'));
    });
});

window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay') && e.target.id !== 'match-overlay') {
        closeModal(e.target);
    }
});

function switchTab(tabId) {
    tabBtns.forEach(btn => btn.classList.remove('active'));
    authForms.forEach(form => form.classList.remove('active'));

    document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
    document.getElementById(`${tabId}-form`).classList.add('active');
}

tabBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        const tab = e.target.getAttribute('data-tab');
        switchTab(tab);
    });
});

// Работа с данными (Mokky / LocalStorage)
const SUBJECTS = [
    'Python', 'JavaScript', 'Java', 'C++', 'Алгоритмы',
    'Математика', 'Физика', 'Информатика', 'Химия', 'Биология',
    'Английский язык', 'История', 'Литература', '3D Моделирование'
];

async function getAllUsers() {
    if (MOKKY_API_URL) {
        try {
            const res = await fetch(`${MOKKY_API_URL}/users`);
            if (res.ok) {
                const data = await res.json();
                return data.data ? data.data : data;
            }
        } catch (e) { }
    }
    return JSON.parse(localStorage.getItem('users') || '[]');
}

async function updateSubjectSelect() {
    const select = document.getElementById('choose-subject');
    if (!select) return;

    select.innerHTML = '<option value="" disabled selected>Загрузка статистики...</option>';

    const users = await getAllUsers();

    const counts = {};
    SUBJECTS.forEach(s => counts[s] = 0);

    // Считаем популярность (для всех пользователей: если subject не пустой)
    users.forEach(u => {
        if (u.subject && counts[u.subject] !== undefined) {
            counts[u.subject]++;
        } else if (u.subject && !counts[u.subject]) {
            counts[u.subject] = 1;
        }
    });

    select.innerHTML = '<option value="" disabled selected>Выберите школьный предмет / навык</option>';
    SUBJECTS.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s;
        opt.textContent = `${s} (${counts[s] || 0} чел.)`;
        select.appendChild(opt);
    });
}

async function registerUser(name, email, password) {
    const userData = { name, email, password, subject: '', team: '???', xp: 0, id: Date.now() };

    if (MOKKY_API_URL) {
        try {
            // Сначала пробуем встроенный Auth: /register
            let res = await fetch(`${MOKKY_API_URL}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });
            // Если Auth выключен, пробуем обычную коллекцию /users
            if (res.status === 404) {
                res = await fetch(`${MOKKY_API_URL}/users`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(userData)
                });
            }
            if (!res.ok) throw new Error(`Ошибка сервера: ${res.status}`);
            const data = await res.json();
            return data.data ? data.data : data;
        } catch (error) {
            console.error("Mokky API ошибка:", error);
            alert("Ошибка связи с сервером Mokky. Используется локальное сохранение.");
            return saveLocal(userData);
        }
    } else {
        return saveLocal(userData);
    }
}

async function loginUser(email, password) {
    if (MOKKY_API_URL) {
        try {
            let res = await fetch(`${MOKKY_API_URL}/auth`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            if (res.status === 404) {
                res = await fetch(`${MOKKY_API_URL}/users?email=${email}&password=${password}`);
            }
            if (!res.ok) throw new Error("Неверный логин или пароль");
            const data = await res.json();
            if (data.data) return data.data;
            if (Array.isArray(data) && data.length > 0) return data[0];
            throw new Error("Неверные данные");
        } catch (error) {
            console.error("Mokky API ошибка или неверный логин", error);
            return getLocal(email, password);
        }
    } else {
        return getLocal(email, password);
    }
}

async function updateUserTeam(userId, team, xp) {
    if (MOKKY_API_URL) {
        try {
            const res = await fetch(`${MOKKY_API_URL}/users/${userId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ team, xp })
            });
            if (!res.ok) throw new Error("Не удалось обновить профиль");
            return await res.json();
        } catch (error) {
            console.error("Mokky API ошибка", error);
            return updateLocal(userId, team, xp);
        }
    } else {
        return updateLocal(userId, team, xp);
    }
}

function saveLocal(userData) {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    userData.id = Date.now();
    users.push(userData);
    localStorage.setItem('users', JSON.stringify(users));
    return userData;
}
function getLocal(email, password) {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    return users.find(u => u.email === email && u.password === password) || null;
}
function updateLocal(userId, team, xp) {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex > -1) {
        users[userIndex].team = team;
        users[userIndex].xp = xp;
        localStorage.setItem('users', JSON.stringify(users));
        return users[userIndex];
    }
    return null;
}

function updateProfileUI() {
    if (!currentUser) return;
    document.getElementById('profile-name').textContent = currentUser.name;
    document.getElementById('profile-avatar').textContent = currentUser.name.charAt(0).toUpperCase();
    document.getElementById('profile-team').textContent = currentUser.team;
    document.getElementById('profile-xp').textContent = currentUser.xp;
    document.getElementById('profile-subject-title').textContent = currentUser.subject ? `Ученик (${currentUser.subject})` : 'Ученик';

    openAuthBtn.style.display = 'none';
    openProfileBtn.style.display = 'inline-flex';
}

if (loginForm) loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = loginForm.querySelector('button');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Входим...';
    submitBtn.disabled = true;

    try {
        const email = loginForm.querySelector('input[type="email"]').value;
        const password = loginForm.querySelector('input[type="password"]').value;

        const user = await loginUser(email, password);
        if (user) {
            setCurrentUser(user);
            updateProfileUI();
            closeModal(authModal);
            loginForm.reset();
        } else {
            alert('Неверный логин или пароль');
        }
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
});

if (registerForm) registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = registerForm.querySelector('button');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Обработка...';
    submitBtn.disabled = true;

    try {
        const name = registerForm.querySelector('input[type="text"]').value;
        const email = registerForm.querySelector('input[type="email"]').value;
        const password = registerForm.querySelector('input[type="password"]').value;

        const user = await registerUser(name, email, password);
        if (user) {
            setCurrentUser(user);
            updateProfileUI();
            closeModal(authModal);
            registerForm.reset();
            alert('Регистрация успешна!"');
        } else {
            alert('Ошибка при регистрации. Попробуйте еще раз.');
        }
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
});

// Сохранение выбранного направления
const subjectModal = document.getElementById('subject-modal');
if (document.getElementById('save-subject-btn')) {
    document.getElementById('save-subject-btn').addEventListener('click', async () => {
        const select = document.getElementById('choose-subject');
        if (!select.value) {
            alert('Пожалуйста, выберите направление!');
            return;
        }

        const originalText = document.getElementById('save-subject-btn').textContent;
        document.getElementById('save-subject-btn').textContent = 'Сохранение...';

        if (MOKKY_API_URL) {
            try {
                const res = await fetch(`${MOKKY_API_URL}/users/${currentUser.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ subject: select.value })
                });
                if (res.ok) setCurrentUser(await res.json());
            } catch (e) { }
        } else {
            const users = JSON.parse(localStorage.getItem('users') || '[]');
            const userIndex = users.findIndex(u => u.id === currentUser.id);
            if (userIndex > -1) {
                users[userIndex].subject = select.value;
                localStorage.setItem('users', JSON.stringify(users));
                setCurrentUser(users[userIndex]);
            }
        }

        document.getElementById('save-subject-btn').textContent = originalText;
        updateProfileUI();
        closeModal(subjectModal);

        // Сразу запускаем подбор команды после выбора направления
        if (findTeamBtn) findTeamBtn.click();
    });
}

if (logoutBtn) logoutBtn.addEventListener('click', () => {
    setCurrentUser(null);
    closeModal(profileModal);
    openAuthBtn.style.display = 'inline-flex';
    openProfileBtn.style.display = 'none';
});

// Кнопка "Найти свою команду"
if (findTeamBtn) findTeamBtn.addEventListener('click', () => {
    if (!currentUser) {
        switchTab('register');
        openModal(authModal);
        return;
    }

    if (!currentUser.subject || currentUser.subject === '') {
        updateSubjectSelect();
        openModal(document.getElementById('subject-modal'));
        return;
    }

    // Если уже есть команда
    if (currentUser.team !== '???') {
        openModal(profileModal);
        return;
    }

    // Симуляция подбора (определение)
    openModal(matchOverlay);

    setTimeout(async () => {
        closeModal(matchOverlay);
        // Обновляем данные на бэке
        const teamName = currentUser.subject ? `Команда (${currentUser.subject})` : 'Dream Team';
        const updatedUser = await updateUserTeam(currentUser.id, teamName, 0); // XP start at 0
        setCurrentUser(updatedUser);
        updateProfileUI();
        openModal(profileModal);
    }, 3000);
});
