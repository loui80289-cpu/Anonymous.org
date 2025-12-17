// Простой фронтенд: логин, правила, посты + комментарии (localStorage)
(function(){
  const qs = s => document.querySelector(s)
  const qsa = s => document.querySelectorAll(s)

  // DOM
  const loginModal = qs('#loginModal')
  const rulesModal = qs('#rulesModal')
  const app = qs('#app')
  const usernameInput = qs('#usernameInput')
  const passwordInput = qs('#passwordInput')
  const loginBtn = qs('#loginBtn')
  const anonBtn = qs('#anonBtn')
  const openRules = qs('#openRules')
  const closeRules = qs('#closeRules')
  const currentUserSpan = qs('#currentUser')

  const postUser = qs('#postUser')
  const postText = qs('#postText')
  const publishBtn = qs('#publishBtn')
  const postsContainer = qs('#postsContainer')
  const fab = qs('#fab')
  const postModal = qs('#postModal')
  const postModalAuthor = qs('#postModalAuthor')
  const postModalContent = qs('#postModalContent')
  const closePostModal = qs('#closePostModal')
  const postModalComment = qs('#postModalComment')
  const postModalSend = qs('#postModalSend')
  const postModalComments = qs('#postModalComments')

  const STORAGE_KEY = 'anon_posts_v1'
  const DELETED_KEY = 'anon_posts_deleted_v1'
  const POSTS_CLEARED_FLAG = 'anon_posts_cleared_v1'
  const creatorReadBtn = qs('#creatorRead')
  const creatorModal = qs('#creatorModal')
  const closeCreator = qs('#closeCreator')
  const deleteConfirmModal = qs('#deleteConfirmModal')
  const deleteCancel = qs('#deleteCancel')
  const deleteConfirm = qs('#deleteConfirm')
  const closeDeleteConfirm = qs('#closeDeleteConfirm')

  // helpers
  function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
  function nowStr(){return new Date().toLocaleString()}

  // storage
  function loadPosts(){
    try{const raw = localStorage.getItem(STORAGE_KEY); return raw?JSON.parse(raw):[] }catch(e){return[]}
  }
  function savePosts(posts){localStorage.setItem(STORAGE_KEY,JSON.stringify(posts))}

  // render
  function renderPosts(){
    const posts = loadPosts().slice().reverse()
    postsContainer.innerHTML = ''
    if(!posts.length){postsContainer.innerHTML = '<div class="post"><div class="meta">Нет постов. Станьте первым!</div></div>'; return}
    posts.forEach(p=>{
      const el = document.createElement('div'); el.className='post'
      el.innerHTML = `
        <div class="meta">
          <div class="meta-left"><div class="avatar">${escapeHtml((p.username||'A').charAt(0).toUpperCase())}</div><strong>${escapeHtml(p.username)}</strong></div>
          <div class="meta-right"><span>${escapeHtml(p.time)}</span></div>
        </div>
          <div class="post-actions" style="margin-top:10px;display:flex;gap:8px;justify-content:flex-end">
            <button class="read-post btn" data-postid="${p.id}">Читать пост</button>
            ${ escapeHtml(getCurrentUser()) === escapeHtml(p.username) ? `<button class="delete-post btn" data-postid="${p.id}">Удалить пост</button>` : '' }
          </div>
      `
      postsContainer.appendChild(el)
    })
    
    // attach read post listeners
    qsa('.read-post').forEach(b=>{
      b.addEventListener('click', ()=>{
        const pid = b.dataset.postid
        const posts = loadPosts()
        const post = posts.find(x=>x.id===pid)
        if(!post) return
        // populate modal
        postModalAuthor.textContent = post.username
        postModalContent.textContent = post.text
        // render comments in modal
        renderPostModalComments(pid)
        postModal && postModal.classList.add('visible')
        // store current post id on modal for sending comments
        postModal.dataset.currentPost = pid
      })
    })

    // attach delete listeners (only shown for owner)
    qsa('.delete-post').forEach(b=>{
      b.addEventListener('click', ()=>{
        const pid = b.dataset.postid
        // open confirm modal
        if(deleteConfirmModal) deleteConfirmModal.classList.add('visible')
        // store pending id
        if(deleteConfirmModal) deleteConfirmModal.dataset.postId = pid
      })
    })

    // mobile menu buttons (shown on small screens)
    qsa('.menu-btn').forEach(m=>{
      m.addEventListener('click', ()=>{
        const pid = m.dataset.postid
        // show simple confirm on mobile if owner
        const posts = loadPosts(); const post = posts.find(x=>x.id===pid)
        if(!post) return
        if(post.username === getCurrentUser()){
          if(deleteConfirmModal) deleteConfirmModal.classList.add('visible')
          if(deleteConfirmModal) deleteConfirmModal.dataset.postId = pid
        } else {
          alert('Только создатель может удалить пост')
        }
      })
    })
  }

  function renderPostModalComments(pid){
    const posts = loadPosts()
    const post = posts.find(x=>x.id===pid)
    if(!post){ postModalComments && (postModalComments.innerHTML = '<div class="comment" style="opacity:.7">Комментариев пока нет</div>'); return }
    const comments = post.comments || []
    if(!postModalComments) return
    if(!comments.length){ postModalComments.innerHTML = '<div class="comment" style="opacity:.7">Комментариев пока нет</div>'; return }
    postModalComments.innerHTML = comments.map(c=>`<div class="comment"><strong>${escapeHtml(c.username)}</strong> <span style="color:var(--muted);font-size:13px;margin-left:8px">${escapeHtml(c.time)}</span><div style="margin-top:6px;color:#fff">${escapeHtml(c.text)}</div></div>`).join('')
    // scroll to bottom
    postModalComments.scrollTop = postModalComments.scrollHeight
  }

  // update sidebar stats
  function updateStats(){
    const posts = loadPosts()
    const statPosts = qs('#statPosts')
    const statComments = qs('#statComments')
    const statUsers = qs('#statUsers')
    statPosts && (statPosts.textContent = posts.length)
    let comments = 0
    const users = new Set()
    posts.forEach(p=>{ users.add(p.username); if(p.comments) comments += p.comments.length })
    statComments && (statComments.textContent = comments)
    statUsers && (statUsers.textContent = users.size)
  }

  function escapeHtml(s){ return String(s).replace(/[&<>\""]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]||c)) }

  // login
  function getCurrentUser(){
    return localStorage.getItem('current_user') || 'Аноним'
  }

  function setCurrentUser(name){
    localStorage.setItem('current_user', name)
    currentUserSpan.textContent = name
    postUser.value = name
    // поменять заголовок героя на Anonymous.net при входе
    const heroTitle = document.querySelector('.hero h1')
    if(heroTitle) heroTitle.textContent = 'Anonymous.net'
  }

  loginBtn.addEventListener('click', ()=>{
    const name = usernameInput.value.trim()
    if(!name){ alert('Введите username или войдите анонимно'); return }
    setCurrentUser(name)
    closeLogin()
  })

  anonBtn.addEventListener('click', ()=>{
    const name = 'Аноним_'+Math.random().toString(36).slice(2,7)
    setCurrentUser(name)
    closeLogin()
  })

  function closeLogin(){ loginModal.classList.remove('visible'); app.classList.remove('hidden'); renderPosts() }

  // rules
  openRules.addEventListener('click', ()=>{ rulesModal.classList.add('visible') })
  closeRules.addEventListener('click', ()=>{ rulesModal.classList.remove('visible') })

  // One-time clear of all posts (удали сейчас все посты) — выполнится только один раз
  if(!localStorage.getItem(POSTS_CLEARED_FLAG)){
    localStorage.removeItem(STORAGE_KEY)
    localStorage.setItem(POSTS_CLEARED_FLAG, '1')
  }

  // publish
  publishBtn.addEventListener('click', ()=>{
    const username = (postUser.value||getCurrentUser()).trim() || getCurrentUser()
    const text = postText.value.trim()
    if(!text){ alert('Введите текст поста'); return }
    const posts = loadPosts()
    posts.push({id:uid(),username:username,text:text,time:nowStr(),comments:[]})
    savePosts(posts)
    postText.value = ''
    // switch to read
    switchTab('read')
    renderPosts()
    updateStats()
  })

  // FAB quick action: открыть вкладку 'Выложить' и фокус на поле
  if(fab){
    fab.addEventListener('click', ()=>{
      switchTab('post')
      postUser.value = getCurrentUser()
      postText.focus()
    })
  }

  // creator modal
  creatorReadBtn && creatorReadBtn.addEventListener('click', ()=>{
    creatorModal && creatorModal.classList.add('visible')
  })
  closeCreator && closeCreator.addEventListener('click', ()=>{
    creatorModal && creatorModal.classList.remove('visible')
  })

  // post modal close/send
  closePostModal && closePostModal.addEventListener('click', ()=>{ postModal && postModal.classList.remove('visible'); postModalComment.value = '' })
  postModalSend && postModalSend.addEventListener('click', ()=>{
    const pid = postModal && postModal.dataset.currentPost
    if(!pid) return
    const text = (postModalComment.value||'').trim()
    if(!text) return
    const posts = loadPosts()
    const idx = posts.findIndex(x=>x.id===pid)
    if(idx===-1) return
    posts[idx].comments = posts[idx].comments || []
    posts[idx].comments.push({id:uid(),username:getCurrentUser(),text:text,time:nowStr()})
    savePosts(posts)
    postModalComment.value = ''
    // re-render comments inside modal and update main feed stats
    renderPostModalComments(pid)
    renderPosts()
    updateStats()
  })

  // delete confirm handlers
  deleteCancel && deleteCancel.addEventListener('click', ()=>{ if(deleteConfirmModal) deleteConfirmModal.classList.remove('visible'); deleteConfirmModal && (deleteConfirmModal.dataset.postId='') })
  closeDeleteConfirm && closeDeleteConfirm.addEventListener('click', ()=>{ if(deleteConfirmModal) deleteConfirmModal.classList.remove('visible'); deleteConfirmModal && (deleteConfirmModal.dataset.postId='') })
  deleteConfirm && deleteConfirm.addEventListener('click', ()=>{
    const pid = deleteConfirmModal && deleteConfirmModal.dataset.postId
    if(!pid) { if(deleteConfirmModal) deleteConfirmModal.classList.remove('visible'); return }
    const posts = loadPosts()
    const idx = posts.findIndex(x=>x.id===pid)
    if(idx===-1){ if(deleteConfirmModal) deleteConfirmModal.classList.remove('visible'); return }
    // ensure current user is owner
    if(posts[idx].username !== getCurrentUser()){ alert('Только создатель может удалить пост'); if(deleteConfirmModal) deleteConfirmModal.classList.remove('visible'); return }
    // move post to deleted storage (recycle bin)
    const deleted = (()=>{try{return JSON.parse(localStorage.getItem(DELETED_KEY))||[] }catch(e){return[]}})()
    const removed = posts.splice(idx,1)[0]
    removed.deletedAt = nowStr()
    deleted.push(removed)
    localStorage.setItem(DELETED_KEY, JSON.stringify(deleted))
    savePosts(posts)
    if(deleteConfirmModal) deleteConfirmModal.classList.remove('visible')
    renderPosts()
    updateStats()
  })

  // recycle bin handlers
  const recycleModal = qs('#recycleModal')
  const openRecycle = qs('#openRecycle')
  const closeRecycle = qs('#closeRecycle')
  const recycleBody = qs('#recycleBody')
  const recycleCount = qs('#recycleCount')
  const clearRecycle = qs('#clearRecycle')

  function updateRecycleCount(){
    try{const d = JSON.parse(localStorage.getItem(DELETED_KEY))||[]; if(recycleCount) recycleCount.textContent = d.length}catch(e){if(recycleCount) recycleCount.textContent = '0'}
  }

  openRecycle && openRecycle.addEventListener('click', ()=>{
    const deleted = (()=>{try{return JSON.parse(localStorage.getItem(DELETED_KEY))||[] }catch(e){return[]}})()
    recycleBody.innerHTML = ''
    if(!deleted.length){ recycleBody.innerHTML = '<div class="post">Корзина пуста</div>' }
    deleted.slice().reverse().forEach(d=>{
      const item = document.createElement('div'); item.className='recycle-item'
      item.innerHTML = `<div class="meta"><div class="avatar">${escapeHtml((d.username||'A').charAt(0).toUpperCase())}</div><div><strong>${escapeHtml(d.username)}</strong><div style="font-size:13px;color:var(--muted)">${escapeHtml(d.deletedAt)}</div></div></div><div class="actions"><button class="btn restore" data-id="${d.id}">Восстановить</button><button class="btn permadelete" data-id="${d.id}">Удалить навсегда</button></div>`
      recycleBody.appendChild(item)
    })
    recycleModal && recycleModal.classList.add('visible')
  })

  closeRecycle && closeRecycle.addEventListener('click', ()=>{ recycleModal && recycleModal.classList.remove('visible') })

  // restore / permadelete handlers
  document.addEventListener('click', (e)=>{
    const target = e.target
    if(target && target.matches('.btn.restore')){
      const id = target.dataset.id
      const deleted = JSON.parse(localStorage.getItem(DELETED_KEY))||[]
      const idx = deleted.findIndex(x=>x.id===id)
      if(idx===-1) return
      const item = deleted.splice(idx,1)[0]
      const posts = loadPosts()
      posts.push(item)
      savePosts(posts)
      localStorage.setItem(DELETED_KEY, JSON.stringify(deleted))
      updateRecycleCount()
      renderPosts()
      // remove item from UI
      target.closest('.recycle-item').remove()
    }
    if(target && target.matches('.btn.permadelete')){
      const id = target.dataset.id
      let deleted = JSON.parse(localStorage.getItem(DELETED_KEY))||[]
      deleted = deleted.filter(x=>x.id!==id)
      localStorage.setItem(DELETED_KEY, JSON.stringify(deleted))
      updateRecycleCount()
      target.closest('.recycle-item').remove()
    }
  })

  clearRecycle && clearRecycle.addEventListener('click', ()=>{
    if(confirm('Очистить корзину? Это действие необратимо.')){
      localStorage.removeItem(DELETED_KEY)
      updateRecycleCount()
      recycleBody.innerHTML = '<div class="post">Корзина пуста</div>'
    }
  })

  // initial recycle count
  updateRecycleCount()

  // search/filter
  const searchInput = qs('#searchInput')
  const searchClear = qs('#searchClear')
  function applySearch(){
    const q = (searchInput.value||'').trim().toLowerCase()
    const posts = loadPosts().slice().reverse()
    const filtered = posts.filter(p => p.text.toLowerCase().includes(q) || p.username.toLowerCase().includes(q))
    postsContainer.innerHTML = ''
    if(!filtered.length){postsContainer.innerHTML = '<div class="post"><div class="meta">Ничего не найдено</div></div>'; return}
    filtered.forEach(p=>{
      const el = document.createElement('div'); el.className='post'
      el.innerHTML = `
        <div class="meta">
          <div class="meta-left"><div class="avatar">${escapeHtml((p.username||'A').charAt(0).toUpperCase())}</div><strong>${escapeHtml(p.username)}</strong></div>
          <div class="meta-right"><span>${escapeHtml(p.time)}</span></div>
        </div>
        <div class="post-actions" style="margin-top:10px;display:flex;justify-content:flex-end"><button class="read-post btn" data-postid="${p.id}">Читать пост</button></div>
      `
      postsContainer.appendChild(el)
    })
    // attach read post listeners (same behaviour as main feed)
    qsa('.read-post').forEach(b=>{
      b.addEventListener('click', ()=>{
        const pid = b.dataset.postid
        const posts = loadPosts()
        const post = posts.find(x=>x.id===pid)
        if(!post) return
        postModalAuthor.textContent = post.username
        postModalContent.textContent = post.text
        postModal && postModal.classList.add('visible')
        postModal.dataset.currentPost = pid
      })
    })
  }
  searchInput && searchInput.addEventListener('input', applySearch)
  searchClear && searchClear.addEventListener('click', ()=>{ if(searchInput) searchInput.value=''; renderPosts(); updateStats() })

  // filters removed — no-op

  // tabs
  qsa('.tab-btn').forEach(b=>b.addEventListener('click', ()=>{ switchTab(b.dataset.tab) }))
  function switchTab(name){ qsa('.tab-btn').forEach(x=>x.classList.toggle('active', x.dataset.tab===name)); qsa('.tab-section').forEach(s=>s.classList.toggle('hidden', s.id!==name)) }

  // init
  setCurrentUser(getCurrentUser())
  // render initial posts if any
  renderPosts()
  updateStats()

})();
