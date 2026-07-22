document.addEventListener('DOMContentLoaded', async () => {
  const token = localStorage.getItem('token');

  // If no token exists, redirect to login
  if (!token) {
    window.location.href = 'login.html';
    return;
  }

  // ── EXISTING: logout button ──────────────────────────────────
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('token');
      window.location.href = 'login.html';
    });
  }

  // ── EXISTING: fetch profile ──────────────────────────────────
  try {
    const response = await fetch('/api/student/profile', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch profile');
    }

    if (data.success && data.profile) {
      const profile = data.profile;
      
      // Populate fields
      document.getElementById('welcomeName').textContent = profile.first_name || 'Student';
      document.getElementById('studentIdDisplay').innerHTML = `Student ID: <strong>${profile.student_id || 'N/A'}</strong>`;
      
      const setValue = (id, value) => {
        const el = document.getElementById(id);
        if (el) {
          // Safely convert to string before trimming — handles null, numbers, etc.
          const str = (value !== null && value !== undefined) ? String(value) : '';
          el.textContent = str.trim() !== '' ? str : 'N/A';
        }
      };

      // Existing Profile Card
      setValue('firstName', profile.first_name);
      setValue('lastName', profile.last_name);
      setValue('userName', profile.username);
      setValue('emailAddress', profile.email);
      setValue('dob', profile.dob);
      setValue('gender', profile.gender);
      setValue('bloodGroup', profile.blood_group);

      // Header Bar dynamic fields
      const hdrName = profile.first_name || 'Student';
      const initial = (hdrName.charAt(0) || '-').toUpperCase();
      setValue('hdrWelcomeName', hdrName);
      setValue('avatarInitials', initial);
      setValue('ddAvatarLg', initial);
      
      const fullName = `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Student';
      setValue('ddFullName', fullName);
      
      const uname = profile.username ? `@${profile.username}` : '@unknown';
      setValue('ddUsername', uname);

      // Dropdown Profile info
      setValue('ddFirstName', profile.first_name);
      setValue('ddLastName', profile.last_name);
      setValue('ddEmail', profile.email);
      setValue('ddDob', profile.dob);
      setValue('ddGender', profile.gender);
      setValue('ddBlood', profile.blood_group);

      if (profile.created_at) {
        const date = new Date(profile.created_at);
        setValue('createdAt', date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }));
        setValue('ddCreated', date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }));
      } else {
        setValue('createdAt', 'N/A');
        setValue('ddCreated', 'N/A');
      }
    } else {
      throw new Error('Invalid profile data received');
    }
  } catch (error) {
    console.error('Error loading dashboard:', error);
    alert('Session expired or invalid. Please login again.');
    localStorage.removeItem('token');
    window.location.href = 'login.html';
  }

  // ═══════════════════════════════════════════════════════════
  // SECTION 2 — QUICK ACTION BUTTONS
  // ═══════════════════════════════════════════════════════════

  /** Ripple effect helper for action buttons */
  function addRipple(btn, e) {
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const el = document.createElement('span');
    el.className = 'ripple-el';
    el.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - rect.left - size/2}px;top:${e.clientY - rect.top - size/2}px;`;
    btn.appendChild(el);
    setTimeout(() => el.remove(), 520);
  }

  // 1. Edit Profile
  const btnEdit = document.getElementById('btnEditProfile');
  if (btnEdit) {
    btnEdit.addEventListener('click', (e) => {
      addRipple(btnEdit, e);
      setTimeout(() => { window.location.href = 'edit-profile.html'; }, 300);
    });
  }

  // 2. Change Password
  const btnPwd = document.getElementById('btnChangePassword');
  if (btnPwd) {
    btnPwd.addEventListener('click', (e) => {
      addRipple(btnPwd, e);
      setTimeout(() => { window.location.href = 'change-password.html'; }, 300);
    });
  }

  // 3. View Academic Details
  const btnAcademic = document.getElementById('btnAcademic');
  if (btnAcademic) {
    btnAcademic.addEventListener('click', (e) => {
      addRipple(btnAcademic, e);
      setTimeout(() => { window.location.href = 'academic-details.html'; }, 300);
    });
  }

  // 4. Download ID Card
  const btnIdCard = document.getElementById('btnIdCard');
  if (btnIdCard) {
    btnIdCard.addEventListener('click', (e) => {
      addRipple(btnIdCard, e);
      setTimeout(() => { window.location.href = 'id-card.html'; }, 300);
    });
  }

  // ═══════════════════════════════════════════════════════════
  // SECTION 3 — NOTIFICATIONS PANEL & DROPDOWN MARK-READ
  // ═══════════════════════════════════════════════════════════

  const btnMarkAll   = document.getElementById('btnMarkAllRead');
  const notifCount   = document.getElementById('notifCount');
  
  const ddMarkAll = document.getElementById('ddMarkAllRead');
  const ddNotifCount = document.getElementById('ddNotifCount');
  const bellBadge = document.getElementById('bellBadge');

  function markAllNotificationsRead() {
    // Remove all red dots (from both side panel and dropdown)
    document.querySelectorAll('.notif-dot, .dd-ni-dot').forEach(dot => dot.remove());
    
    // Hide all count badges
    if (notifCount) { notifCount.textContent = '0'; notifCount.style.display = 'none'; }
    if (ddNotifCount) { ddNotifCount.textContent = '0'; ddNotifCount.style.display = 'none'; }
    if (bellBadge) { bellBadge.style.display = 'none'; }
    
    // Dim read items slightly
    document.querySelectorAll('.notif-item, .dd-notif-item').forEach(item => {
      item.style.opacity = '0.6';
    });
    
    // Disable buttons
    if (btnMarkAll) {
      btnMarkAll.textContent = 'All read ✓';
      btnMarkAll.disabled = true;
      btnMarkAll.style.cursor = 'default';
    }
    if (ddMarkAll) {
      ddMarkAll.textContent = 'All read ✓';
      ddMarkAll.disabled = true;
      ddMarkAll.style.cursor = 'default';
    }
  }

  if (btnMarkAll) {
    btnMarkAll.addEventListener('click', markAllNotificationsRead);
  }
  if (ddMarkAll) {
    ddMarkAll.addEventListener('click', markAllNotificationsRead);
  }

  // ═══════════════════════════════════════════════════════════
  // SECTION 4 — HEADER DROPDOWNS
  // ═══════════════════════════════════════════════════════════

  const bellBtn = document.getElementById('bellBtn');
  const notifDropdown = document.getElementById('notifDropdown');
  const avatarBtn = document.getElementById('avatarBtn');
  const profileDropdown = document.getElementById('profileDropdown');

  function closeAllDropdowns() {
    if (notifDropdown) notifDropdown.classList.remove('open');
    if (profileDropdown) profileDropdown.classList.remove('open');
    if (bellBtn) bellBtn.classList.remove('active');
    if (avatarBtn) avatarBtn.classList.remove('active');
  }

  if (bellBtn && notifDropdown) {
    bellBtn.addEventListener('click', (e) => {
      e.stopPropagation(); // prevent document click
      const isOpen = notifDropdown.classList.contains('open');
      closeAllDropdowns();
      if (!isOpen) {
        notifDropdown.classList.add('open');
        bellBtn.classList.add('active');
      }
    });
  }

  if (avatarBtn && profileDropdown) {
    avatarBtn.addEventListener('click', (e) => {
      e.stopPropagation(); // prevent document click
      const isOpen = profileDropdown.classList.contains('open');
      closeAllDropdowns();
      if (!isOpen) {
        profileDropdown.classList.add('open');
        avatarBtn.classList.add('active');
      }
    });
  }

  // Prevent closing when clicking inside the dropdowns
  if (notifDropdown) {
    notifDropdown.addEventListener('click', (e) => e.stopPropagation());
  }
  if (profileDropdown) {
    profileDropdown.addEventListener('click', (e) => e.stopPropagation());
  }

  // Close when clicking anywhere else
  document.addEventListener('click', () => {
    closeAllDropdowns();
  });
});

