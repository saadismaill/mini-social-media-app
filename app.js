(function () {
  const STORAGE_KEYS = {
    USERS: "miniSocialUsers",
    CURRENT_USER: "miniSocialCurrentUser",
    POSTS: "miniSocialPosts",
    SORT_MODE: "miniSocialSortMode",
  };

  const SORT_MODES = {
    LATEST: "latest",
    OLDEST: "oldest",
    MOST_LIKED: "most-liked",
  };

  let users = [];
  let currentUser = null;
  let posts = [];
  const appState = {
    searchQuery: "",
    sortMode: SORT_MODES.LATEST,
  };

  const authSection = document.getElementById("auth-section");
  const feedSection = document.getElementById("feed-section");

  const tabSignup = document.getElementById("tab-signup");
  const tabLogin = document.getElementById("tab-login");

  const signupForm = document.getElementById("signup-form");
  const loginForm = document.getElementById("login-form");
  const authMessageEl = document.getElementById("auth-message");

  const welcomeTextEl = document.getElementById("welcome-text");
  const logoutBtn = document.getElementById("logout-btn");
  const searchInput = document.getElementById("search-input");
  const sortSelect = document.getElementById("sort-select");

  const createPostForm = document.getElementById("create-post-form");
  const postTextInput = document.getElementById("post-text");
  const postImageUrlInput = document.getElementById("post-image-url");
  const emojiButtons = document.querySelectorAll(".emoji-btn");

  const postsContainer = document.getElementById("posts-container");

  function safeParseJSON(str, fallback) {
    try {
      const value = JSON.parse(str);
      return value ?? fallback;
    } catch (e) {
      return fallback;
    }
  }

  function loadFromStorage() {
    const storedUsers = localStorage.getItem(STORAGE_KEYS.USERS);
    if (storedUsers) {
      users = safeParseJSON(storedUsers, []);
    }

    const storedPosts = localStorage.getItem(STORAGE_KEYS.POSTS);
    if (storedPosts) {
      posts = safeParseJSON(storedPosts, []);
    }

    const storedSort = localStorage.getItem(STORAGE_KEYS.SORT_MODE);
    if (storedSort && Object.values(SORT_MODES).includes(storedSort)) {
      appState.sortMode = storedSort;
      sortSelect.value = storedSort;
    }

    const storedCurrentUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (storedCurrentUser) {
      currentUser = safeParseJSON(storedCurrentUser, null);
    }
  }

  function saveUsersToStorage() {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  }

  function savePostsToStorage() {
    localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(posts));
  }

  function saveCurrentUserToStorage() {
    if (currentUser) {
      localStorage.setItem(
        STORAGE_KEYS.CURRENT_USER,
        JSON.stringify(currentUser)
      );
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
  }

  function setAuthMessage(message, isError = false) {
    authMessageEl.textContent = message || "";
    authMessageEl.style.color = isError ? "#f97373" : "var(--text-soft)";
  }

  function showAuthView() {
    authSection.classList.remove("hidden");
    feedSection.classList.add("hidden");
    welcomeTextEl.textContent = "";
  }

  function showFeedView() {
    authSection.classList.add("hidden");
    feedSection.classList.remove("hidden");
    if (currentUser) {
      welcomeTextEl.textContent = `Welcome, ${currentUser.name}`;
    }
    renderPosts();
  }

  function switchToSignup() {
    tabSignup.classList.add("active");
    tabLogin.classList.remove("active");
    signupForm.classList.remove("hidden");
    loginForm.classList.add("hidden");
    setAuthMessage("");
  }

  function switchToLogin() {
    tabSignup.classList.remove("active");
    tabLogin.classList.add("active");
    signupForm.classList.add("hidden");
    loginForm.classList.remove("hidden");
    setAuthMessage("");
  }

  function formatDateTime(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function getVisiblePosts() {
    const query = appState.searchQuery.trim().toLowerCase();
    let result = posts.slice();
    if (query) {
      result = result.filter((post) => {
        const text = (post.text || "").toLowerCase();
        const author = (post.authorName || "").toLowerCase();
        return text.includes(query) || author.includes(query);
      });
    }

    switch (appState.sortMode) {
      case SORT_MODES.OLDEST:
        result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        break;
      case SORT_MODES.MOST_LIKED:
        result.sort((a, b) => {
          if (b.likeCount !== a.likeCount) return b.likeCount - a.likeCount;
          return new Date(b.createdAt) - new Date(a.createdAt);
        });
        break;
      case SORT_MODES.LATEST:
      default:
        result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return result;
  }

  function renderPosts() {
    postsContainer.innerHTML = "";
    const visible = getVisiblePosts();
    if (!visible.length) {
      const emptyEl = document.createElement("p");
      emptyEl.textContent = "No posts yet. Share something!";
      emptyEl.style.fontSize = "0.9rem";
      emptyEl.style.color = "var(--text-soft)";
      postsContainer.appendChild(emptyEl);
      return;
    }

    visible.forEach((post) => {
      const card = document.createElement("article");
      card.className = "post-card";
      card.dataset.id = String(post.id);

      const header = document.createElement("div");
      header.className = "post-header";

      const authorEl = document.createElement("div");
      authorEl.className = "post-author";
      authorEl.textContent = post.authorName || "Anonymous";

      const metaEl = document.createElement("div");
      metaEl.className = "post-meta";
      metaEl.textContent = formatDateTime(post.createdAt);

      header.appendChild(authorEl);
      header.appendChild(metaEl);

      const body = document.createElement("div");
      body.className = "post-body";
      body.textContent = post.text;

      let imageEl = null;
      if (post.imageUrl) {
        imageEl = document.createElement("img");
        imageEl.className = "post-image";
        imageEl.src = post.imageUrl;
        imageEl.alt = "Post image";
        imageEl.loading = "lazy";
      }

      const footer = document.createElement("div");
      footer.className = "post-footer";

      const actions = document.createElement("div");
      actions.className = "post-actions";

      const likeBtn = document.createElement("button");
      likeBtn.type = "button";
      likeBtn.className = "icon-text-btn";
      likeBtn.dataset.action = "like";

      const heartSpan = document.createElement("span");
      heartSpan.className = "heart";
      const isLiked =
        currentUser &&
        Array.isArray(post.likedBy) &&
        post.likedBy.includes(currentUser.email);
      heartSpan.textContent = isLiked ? "❤️" : "🤍";
      if (isLiked) heartSpan.classList.add("liked");

      const countSpan = document.createElement("span");
      countSpan.className = "like-count";
      countSpan.textContent = `${post.likeCount || 0} Like${
        post.likeCount === 1 ? "" : "s"
      }`;

      likeBtn.appendChild(heartSpan);
      likeBtn.appendChild(countSpan);

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "icon-text-btn danger";
      deleteBtn.dataset.action = "delete";
      deleteBtn.innerHTML = "🗑️ <span>Delete</span>";

      actions.appendChild(likeBtn);
      actions.appendChild(deleteBtn);

      footer.appendChild(actions);

      card.appendChild(header);
      card.appendChild(body);
      if (imageEl) card.appendChild(imageEl);
      card.appendChild(footer);

      postsContainer.appendChild(card);
    });
  }

  function handleSignupSubmit(event) {
    event.preventDefault();
    const name = document.getElementById("signup-name").value.trim();
    const email = document
      .getElementById("signup-email")
      .value.trim()
      .toLowerCase();
    const password = document.getElementById("signup-password").value;

    if (!name || !email || !password) {
      setAuthMessage("Please fill all fields.", true);
      return;
    }

    const existing = users.find((u) => u.email === email);
    if (existing) {
      setAuthMessage(
        "An account with this email already exists. Please login.",
        true
      );
      switchToLogin();
      return;
    }

    const user = { name, email, password };
    users.push(user);
    saveUsersToStorage();

    setAuthMessage("Account created! You can login now.");
    switchToLogin();
  }

  function handleLoginSubmit(event) {
    event.preventDefault();
    const email = document
      .getElementById("login-email")
      .value.trim()
      .toLowerCase();
    const password = document.getElementById("login-password").value;

    if (!email || !password) {
      setAuthMessage("Please enter email and password.", true);
      return;
    }

    const user = users.find(
      (u) => u.email === email && u.password === password
    );
    if (!user) {
      setAuthMessage("Invalid email or password.", true);
      return;
    }

    currentUser = { name: user.name, email: user.email };
    saveCurrentUserToStorage();
    setAuthMessage("");

    if (window.Swal) {
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: "Logged in successfully",
        showConfirmButton: false,
        timer: 1800,
        timerProgressBar: true,
      });
    }

    showFeedView();
  }

  function handleLogout() {
    currentUser = null;
    saveCurrentUserToStorage();
    showAuthView();
  }

  function handleCreatePost(event) {
    event.preventDefault();
    if (!currentUser) return;

    const text = postTextInput.value.trim();
    const imageUrl = postImageUrlInput.value.trim();

    if (!text) {
      if (window.Swal) {
        Swal.fire({
          icon: "error",
          title: "Post text is empty",
          text: "Please write something before posting.",
          confirmButtonColor: "#3b82f6",
        });
      } else {
        alert("Post text cannot be empty.");
      }
      return;
    }

    const newPost = {
      id: Date.now(),
      authorName: currentUser.name,
      authorEmail: currentUser.email,
      text,
      imageUrl: imageUrl || "",
      createdAt: new Date().toISOString(),
      likeCount: 0,
      likedBy: [],
    };

    posts.push(newPost);
    savePostsToStorage();

    if (window.Swal) {
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: "Post published",
        showConfirmButton: false,
        timer: 1800,
        timerProgressBar: true,
      });
    }

    createPostForm.reset();
    renderPosts();
  }

  async function handlePostsContainerClick(event) {
    const actionBtn = event.target.closest("button[data-action]");
    if (!actionBtn) return;

    const card = actionBtn.closest(".post-card");
    if (!card) return;

    const postId = Number(card.dataset.id);
    const postIndex = posts.findIndex((p) => p.id === postId);
    if (postIndex === -1) return;

    const action = actionBtn.dataset.action;

    if (action === "like") {
      if (!currentUser) return;
      const post = posts[postIndex];
      if (!Array.isArray(post.likedBy)) post.likedBy = [];
      const likedIndex = post.likedBy.indexOf(currentUser.email);
      if (likedIndex === -1) {
        post.likedBy.push(currentUser.email);
        post.likeCount = (post.likeCount || 0) + 1;
      } else {
        post.likedBy.splice(likedIndex, 1);
        post.likeCount = Math.max(0, (post.likeCount || 0) - 1);
      }
      savePostsToStorage();
      renderPosts();
    } else if (action === "delete") {
      if (window.Swal) {
        const result = await Swal.fire({
          title: "Delete this post?",
          text: "This action cannot be undone.",
          icon: "warning",
          showCancelButton: true,
          confirmButtonText: "Yes, delete it",
          cancelButtonText: "Cancel",
          confirmButtonColor: "#e11d48",
          cancelButtonColor: "#6b7280",
        });
        if (!result.isConfirmed) return;
      } else {
        const confirmed = confirm("Delete this post?");
        if (!confirmed) return;
      }
      posts.splice(postIndex, 1);
      savePostsToStorage();
      renderPosts();
    }
  }

  function handleSearchInput(event) {
    appState.searchQuery = event.target.value || "";
    renderPosts();
  }

  function handleSortChange(event) {
    const value = event.target.value;
    if (!Object.values(SORT_MODES).includes(value)) return;
    appState.sortMode = value;
    localStorage.setItem(STORAGE_KEYS.SORT_MODE, value);
    renderPosts();
  }

  function handleEmojiClick(event) {
    const btn = event.currentTarget;
    const emoji = btn.dataset.emoji;
    if (!emoji) return;

    const start = postTextInput.selectionStart;
    const end = postTextInput.selectionEnd;
    const current = postTextInput.value;
    const newValue = current.slice(0, start) + emoji + current.slice(end);
    postTextInput.value = newValue;

    const newPos = start + emoji.length;
    postTextInput.focus();
    postTextInput.setSelectionRange(newPos, newPos);
  }

  function initEventListeners() {
    tabSignup.addEventListener("click", switchToSignup);
    tabLogin.addEventListener("click", switchToLogin);

    signupForm.addEventListener("submit", handleSignupSubmit);
    loginForm.addEventListener("submit", handleLoginSubmit);

    logoutBtn.addEventListener("click", handleLogout);

    createPostForm.addEventListener("submit", handleCreatePost);
    postsContainer.addEventListener("click", handlePostsContainerClick);

    searchInput.addEventListener("input", handleSearchInput);
    sortSelect.addEventListener("change", handleSortChange);

    emojiButtons.forEach((btn) => {
      btn.addEventListener("click", handleEmojiClick);
    });
  }

  function initApp() {
    loadFromStorage();

    initEventListeners();

    if (currentUser) {
      showFeedView();
    } else {
      showAuthView();
    }
  }

  document.addEventListener("DOMContentLoaded", initApp);
})();
