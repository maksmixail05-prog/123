/* ===== CONSTANTS ===== */
const LS_POSTS = 'blog_posts';
const LS_NICKNAME = 'blog_nickname';
const LS_THEME = 'blog_theme';

/* ===== PAGE DETECTION ===== */
const isIndex = !!document.getElementById('postsContainer');
const isCreate = !!document.getElementById('editorContent');
const isPost = !!document.getElementById('postDetail');

/* ===== DOM REFS ===== */
const $ = id => document.getElementById(id);

/* ===== UTILITY ===== */
function formatDate(date) {
    const d = new Date(date);
    const months = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}, ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}

function getInitials(str) {
    return str.trim().charAt(0).toUpperCase() || '?';
}

function getPosts() {
    try {
        return JSON.parse(localStorage.getItem(LS_POSTS)) || [];
    } catch { return []; }
}

function savePosts(posts) {
    localStorage.setItem(LS_POSTS, JSON.stringify(posts));
}

function showToast(msg, type = 'success') {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast ' + type;
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
    clearTimeout(el._hide);
    el._hide = setTimeout(() => el.classList.remove('show'), 2500);
}

/* ===== THEME ===== */
function initTheme() {
    const saved = localStorage.getItem(LS_THEME) || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    const btn = $('themeBtn');
    if (btn) btn.textContent = saved === 'dark' ? '☀️' : '🌙';
}

function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(LS_THEME, next);
    const btn = $('themeBtn');
    if (btn) btn.textContent = next === 'dark' ? '☀️' : '🌙';
}

/* ===== NICKNAME ===== */
function initNickname() {
    const nick = localStorage.getItem(LS_NICKNAME) || 'Аноним';
    const btn = $('nicknameBtn');
    if (btn) btn.innerHTML = `👤 ${nick}`;
    return nick;
}

function getNickname() {
    return localStorage.getItem(LS_NICKNAME) || 'Аноним';
}

function setupNicknameModal() {
    const btn = $('nicknameBtn');
    const modal = $('nicknameModal');
    const input = $('nicknameInput');
    const saveBtn = $('modalSave');
    const cancelBtn = $('modalCancel');
    if (!btn || !modal) return;

    btn.addEventListener('click', () => {
        input.value = getNickname();
        modal.classList.add('active');
        input.focus();
        input.select();
    });

    function close() { modal.classList.remove('active'); }

    saveBtn.addEventListener('click', () => {
        const val = input.value.trim() || 'Аноним';
        localStorage.setItem(LS_NICKNAME, val);
        btn.innerHTML = `👤 ${val}`;
        showToast('Никнейм изменён на «' + val + '»');
        close();
    });

    cancelBtn.addEventListener('click', close);
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    input.addEventListener('keydown', e => { if (e.key === 'Enter') saveBtn.click(); if (e.key === 'Escape') close(); });
}

/* ===== WIKIPEDIA API ===== */
async function fetchWikiArticles(containerId, count = 4) {
    const container = $(containerId);
    if (!container) return;

    container.innerHTML = '';
    for (let i = 0; i < count; i++) {
        const sk = document.createElement('div');
        sk.className = 'wiki-card-skeleton';
        container.appendChild(sk);
    }

    const fetched = [];
    for (let i = 0; i < count; i++) {
        try {
            const res = await fetch('https://ru.wikipedia.org/api/rest_v1/page/random/summary');
            if (!res.ok) continue;
            const data = await res.json();
            fetched.push(data);
        } catch { continue; }
    }

    container.innerHTML = '';
    if (fetched.length === 0) {
        container.innerHTML = '<div class="wiki-card" style="text-align:center;color:var(--text-muted)"><p>Не удалось загрузить новости</p></div>';
        return;
    }

    fetched.forEach(item => {
        const card = document.createElement('div');
        card.className = 'wiki-card';
        card.innerHTML = `
            <div class="wiki-card-title">${item.title || 'Без названия'}</div>
            <div class="wiki-card-text">${item.extract ? item.extract.slice(0, 150) + '...' : 'Нет описания'}</div>
        `;
        card.addEventListener('click', () => {
            if (item.content_urls && item.content_urls.desktop && item.content_urls.desktop.page)
                window.open(item.content_urls.desktop.page, '_blank');
        });
        container.appendChild(card);
    });
}

/* ===== INDEX PAGE ===== */
function renderPosts(posts) {
    const container = $('postsContainer');
    if (!container) return;

    if (!posts || posts.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">💭</div>
                <h3>Пока нет записей</h3>
                <p>Будьте первым — поделитесь своей мыслью!</p>
                <a href="create.html" class="create-btn" style="display:inline-flex;margin-top:16px">➕ Написать</a>
            </div>
        `;
        return;
    }

    container.innerHTML = posts.map(post => {
        const excerpt = post.content.replace(/<[^>]*>/g, '').slice(0, 200);
        const imgHtml = post.images && post.images.length > 0
            ? `<div class="post-card-images">${post.images.slice(0, 3).map(src => `<img src="${src}" alt="">`).join('')}</div>`
            : '';

        return `
            <div class="post-card" data-id="${post.id}">
                <div class="post-card-header">
                    <div class="post-card-author">
                        <div class="post-card-avatar">${getInitials(post.author)}</div>
                        <span>${post.author}</span>
                    </div>
                    <div class="post-card-date">${post.dateStr || formatDate(post.date)}</div>
                </div>
                <div class="post-card-title">${post.title || 'Без заголовка'}</div>
                <div class="post-card-excerpt">${excerpt || 'Нет содержания'}</div>
                ${imgHtml}
            </div>
        `;
    }).join('');

    container.querySelectorAll('.post-card').forEach(card => {
        card.addEventListener('click', () => {
            window.location.href = 'post.html?id=' + card.dataset.id;
        });
    });
}

function loadIndexPosts() {
    const posts = getPosts();
    posts.sort((a, b) => new Date(b.date) - new Date(a.date));
    renderPosts(posts);
    return posts;
}

function setupSearch(posts) {
    const input = $('searchInput');
    const btn = $('searchBtn');
    const feedTitle = $('feedTitle');
    const searchInfo = $('searchInfo');
    if (!input || !btn) return;

    function doSearch() {
        const query = input.value.trim().toLowerCase();
        if (!query) {
            feedTitle.textContent = '📝 Последние обсуждения';
            searchInfo.style.display = 'none';
            posts.sort((a, b) => new Date(b.date) - new Date(a.date));
            renderPosts(posts);
            return;
        }

        const filtered = posts.filter(p =>
            (p.title || '').toLowerCase().includes(query) ||
            (p.content || '').toLowerCase().includes(query) ||
            (p.author || '').toLowerCase().includes(query)
        );

        feedTitle.textContent = `🔍 Результаты поиска`;
        searchInfo.style.display = 'block';
        searchInfo.textContent = `Найдено: ${filtered.length} записей по запросу «${query}»`;
        renderPosts(filtered);
    }

    btn.addEventListener('click', doSearch);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });
}

/* ===== CREATE PAGE ===== */
let uploadedImages = [];

function setupEditor() {
    if (!isCreate) return;

    const editor = $('editorContent');
    const titleInput = $('postTitle');
    const publishBtn = $('publishBtn');
    const imageInput = $('imageInput');
    const previewContainer = $('imagePreviewContainer');

    editor.addEventListener('paste', function(e) {
        e.preventDefault();
        const text = (e.clipboardData || window.clipboardData).getData('text/plain');
        document.execCommand('insertText', false, text);
    });

    imageInput.addEventListener('change', function() {
        const files = Array.from(this.files);
        files.forEach(file => {
            if (!file.type.startsWith('image/')) return;
            if (file.size > 5 * 1024 * 1024) {
                showToast('Файл слишком большой (макс. 5 МБ)', 'error');
                return;
            }
            const reader = new FileReader();
            reader.onload = function(e) {
                uploadedImages.push(e.target.result);
                renderImagePreviews();
            };
            reader.readAsDataURL(file);
        });
        this.value = '';
    });

    function renderImagePreviews() {
        previewContainer.innerHTML = uploadedImages.map((src, idx) => `
            <div class="img-wrapper">
                <img src="${src}" alt="preview">
                <button class="remove-img" data-idx="${idx}">✕</button>
            </div>
        `).join('');
        previewContainer.querySelectorAll('.remove-img').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                const idx = parseInt(this.dataset.idx);
                uploadedImages.splice(idx, 1);
                renderImagePreviews();
            });
        });
    }

    publishBtn.addEventListener('click', function() {
        const title = titleInput.value.trim() || 'Без заголовка';
        const content = editor.innerHTML;
        const plainText = editor.textContent.trim();

        if (!plainText && uploadedImages.length === 0) {
            showToast('Напишите что-нибудь или добавьте изображение', 'error');
            editor.focus();
            return;
        }

        const posts = getPosts();
        const now = new Date();
        const post = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            title: title,
            content: content || '',
            author: getNickname(),
            images: [...uploadedImages],
            date: now.toISOString(),
            dateStr: formatDate(now)
        };

        posts.unshift(post);
        savePosts(posts);
        showToast('Запись опубликована! 🎉');
        setTimeout(() => { window.location.href = 'post.html?id=' + post.id; }, 800);
    });
}

function formatText(command, value = null) {
    document.execCommand(command, false, value);
    const editor = $('editorContent');
    if (editor) editor.focus();
}

/* ===== POST PAGE ===== */
function loadPost() {
    if (!isPost) return;

    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    const detail = $('postDetail');
    const notFound = $('postNotFound');

    if (!id) {
        detail.style.display = 'none';
        notFound.style.display = 'block';
        return;
    }

    const posts = getPosts();
    const post = posts.find(p => p.id === id);

    if (!post) {
        detail.style.display = 'none';
        notFound.style.display = 'block';
        return;
    }

    document.title = post.title + ' — МыслиВслух';

    $('postDetailTitle').textContent = post.title;
    $('postDetailMeta').innerHTML = `
        <span class="author">
            <span class="post-detail-avatar">${getInitials(post.author)}</span>
            <span>${post.author}</span>
        </span>
        <span>·</span>
        <span>${post.dateStr || formatDate(post.date)}</span>
    `;

    $('postDetailBody').innerHTML = post.content || '';

    if (post.images && post.images.length > 0) {
        const imgDiv = document.createElement('div');
        imgDiv.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;margin-top:16px';
        post.images.forEach(src => {
            const img = document.createElement('img');
            img.src = src;
            img.style.cssText = 'max-width:100%;max-height:400px;border-radius:8px;object-fit:contain';
            imgDiv.appendChild(img);
        });
        $('postDetailBody').appendChild(imgDiv);
    }

    const actions = $('postDetailActions');
    if (post.author === getNickname()) {
        actions.innerHTML = `
            <button class="post-action-btn" id="editPostBtn">✏️ Редактировать</button>
            <button class="post-action-btn danger" id="deletePostBtn">🗑️ Удалить</button>
        `;
        $('deletePostBtn').addEventListener('click', function() {
            if (!confirm('Удалить эту запись?')) return;
            const updated = getPosts().filter(p => p.id !== id);
            savePosts(updated);
            showToast('Запись удалена');
            setTimeout(() => { window.location.href = 'index.html'; }, 600);
        });
        $('editPostBtn').addEventListener('click', function() {
            localStorage.setItem('edit_post', JSON.stringify(post));
            window.location.href = 'create.html?edit=' + post.id;
        });
    }
}

/* ===== CREATE PAGE EDIT MODE ===== */
function checkEditMode() {
    if (!isCreate) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('edit')) {
        const editData = localStorage.getItem('edit_post');
        if (editData) {
            try {
                const post = JSON.parse(editData);
                $('postTitle').value = post.title || '';
                $('editorContent').innerHTML = post.content || '';
                uploadedImages = post.images || [];
                renderImagePreviews();

                const publishBtn = $('publishBtn');
                publishBtn.textContent = '💾 Сохранить изменения';
                publishBtn.removeEventListener('click', publishBtn._handler);

                const handler = function() {
                    const title = $('postTitle').value.trim() || 'Без заголовка';
                    const content = $('editorContent').innerHTML;
                    const plainText = $('editorContent').textContent.trim();

                    if (!plainText && uploadedImages.length === 0) {
                        showToast('Напишите что-нибудь', 'error');
                        return;
                    }

                    let posts = getPosts();
                    const idx = posts.findIndex(p => p.id === post.id);
                    if (idx !== -1) {
                        posts[idx].title = title;
                        posts[idx].content = content;
                        posts[idx].images = [...uploadedImages];
                        posts[idx].dateStr = formatDate(new Date());
                        savePosts(posts);
                        showToast('Изменения сохранены! 💾');
                        localStorage.removeItem('edit_post');
                        setTimeout(() => { window.location.href = 'post.html?id=' + post.id; }, 700);
                    } else {
                        showToast('Ошибка: запись не найдена', 'error');
                    }
                };
                publishBtn._handler = handler;
                publishBtn.addEventListener('click', handler);
            } catch { localStorage.removeItem('edit_post'); }
        }
    }
}

function renderImagePreviews() {
    const container = $('imagePreviewContainer');
    if (!container) return;
    container.innerHTML = uploadedImages.map((src, idx) => `
        <div class="img-wrapper">
            <img src="${src}" alt="preview">
            <button class="remove-img" data-idx="${idx}">✕</button>
        </div>
    `).join('');
    container.querySelectorAll('.remove-img').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            const idx = parseInt(this.dataset.idx);
            uploadedImages.splice(idx, 1);
            renderImagePreviews();
        });
    });
}

/* ===== SEARCH FROM HEADER (on create/post pages) ===== */
function setupGlobalSearch() {
    const input = $('searchInput');
    const btn = $('searchBtn');
    if (!input || !btn) return;
    btn.addEventListener('click', () => {
        const q = input.value.trim();
        if (q) window.location.href = 'index.html?search=' + encodeURIComponent(q);
    });
    input.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
            const q = input.value.trim();
            if (q) window.location.href = 'index.html?search=' + encodeURIComponent(q);
        }
    });
}

/* ===== URL SEARCH PARAM ON INDEX ===== */
function handleUrlSearch() {
    if (!isIndex) return;
    const params = new URLSearchParams(window.location.search);
    const q = params.get('search');
    if (q) {
        const input = $('searchInput');
        if (input) {
            input.value = q;
            setTimeout(() => {
                if (window._triggerSearch) window._triggerSearch();
            }, 100);
        }
    }
}

/* ===== INIT ===== */
function init() {
    initTheme();
    initNickname();
    setupNicknameModal();

    if (isCreate) {
        setupEditor();
        checkEditMode();
        setupGlobalSearch();
    } else if (isPost) {
        loadPost();
        setupGlobalSearch();
    } else if (isIndex) {
        const posts = loadIndexPosts();
        const sInput = $('searchInput');
        const sBtn = $('searchBtn');
        const feedTitle = $('feedTitle');
        const searchInfo = $('searchInfo');

        window._triggerSearch = function() {
            const query = sInput.value.trim().toLowerCase();
            if (!query) {
                feedTitle.textContent = '📝 Последние обсуждения';
                searchInfo.style.display = 'none';
                posts.sort((a, b) => new Date(b.date) - new Date(a.date));
                renderPosts(posts);
                return;
            }
            const filtered = posts.filter(p =>
                (p.title || '').toLowerCase().includes(query) ||
                (p.content || '').toLowerCase().includes(query) ||
                (p.author || '').toLowerCase().includes(query)
            );
            feedTitle.textContent = `🔍 Результаты поиска`;
            searchInfo.style.display = 'block';
            searchInfo.textContent = `Найдено: ${filtered.length} записей по запросу «${query}»`;
            renderPosts(filtered);
        };

        sBtn.addEventListener('click', window._triggerSearch);
        sInput.addEventListener('keydown', e => { if (e.key === 'Enter') window._triggerSearch(); });

        handleUrlSearch();

        fetchWikiArticles('leftWikiCards', 4);
        fetchWikiArticles('rightWikiCards', 4);
    }

    const themeBtn = $('themeBtn');
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);
}

document.addEventListener('DOMContentLoaded', init);
