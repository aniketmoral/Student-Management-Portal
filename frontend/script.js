// Student registration portal logic
const form = document.getElementById("studentForm");
const resetBtn = document.getElementById("resetBtn");
const successModal = document.getElementById("successModal");
const modalOkBtn = document.getElementById("modalOkBtn");
const strengthBar = document.querySelector(".strength-bar");
const strengthText = document.getElementById("strengthText");
const progressFill = document.querySelector(".progress-fill");
const progressLabel = document.getElementById("progressLabel");
const progressPercent = document.getElementById("progressPercent");
const reviewContent = document.getElementById("reviewContent");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const registerBtn = document.getElementById("registerBtn");
const stepPanels = Array.from(document.querySelectorAll(".step-panel"));
const stepIndicators = Array.from(document.querySelectorAll(".step-indicator li"));

const studentData = {};
let formCounter = 1;
let currentStep = 1;

function generateStudentId() {
  const year = new Date().getFullYear();
  const id = String(formCounter).padStart(5, "0");
  formCounter += 1;
  return `STU${year}${id}`;
}

function setStudentId() {
  document.getElementById("studentId").value = generateStudentId();
}

function setFieldState(input, isValid, message = "") {
  const field = input.closest(".field");
  const errorEl = field ? field.querySelector(".error-message") : null;

  if (!field || !errorEl) return;

  input.classList.remove("valid", "invalid");

  if (isValid === true) {
    input.classList.add("valid");
    errorEl.textContent = "";
  } else if (isValid === false) {
    input.classList.add("invalid");
    errorEl.textContent = message;
  } else {
    input.classList.remove("valid", "invalid");
    errorEl.textContent = "";
  }
}

function validateName(value) {
  return /^[A-Za-z\s]+$/.test(value.trim());
}

function validateEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function validateMobile(value) {
  return /^\d{10}$/.test(value.trim());
}

function validatePincode(value) {
  return /^\d{6}$/.test(value.trim());
}

function validatePassword(value) {
  return value.length >= 8;
}

function getPasswordStrength(value) {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value)) score += 1;
  if (/[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;

  if (score <= 2) {
    return { label: "Weak", width: "25%", color: "#f15a5a" };
  }
  if (score <= 4) {
    return { label: "Medium", width: "65%", color: "#f2b84b" };
  }
  return { label: "Strong", width: "100%", color: "#2dbd74" };
}

function updatePasswordStrength() {
  const passwordInput = document.getElementById("password");
  const result = getPasswordStrength(passwordInput.value);
  strengthBar.style.width = result.width;
  strengthBar.style.background = result.color;
  strengthText.textContent = `Strength: ${result.label}`;
}

function validateAge(dateString) {
  const birthDate = new Date(dateString);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1;
  }
  return age >= 15 && age <= 40;
}

function validateLettersOnly(value) {
  return /^[A-Za-z\s]+$/.test(value.trim());
}

function validateAlphanumeric(value) {
  return /^[A-Za-z0-9]+$/.test(value.trim());
}

function validateUsername(value) {
  return /^[A-Za-z0-9]{4,}$/.test(value.trim());
}

function validateAdmissionYear(value) {
  if (!/^\d{4}$/.test(String(value).trim())) return false;
  const year = Number(value);
  const thisYear = new Date().getFullYear();
  return year >= 1900 && year <= thisYear;
}

// Course list and mappings
const courseList = [
  "B.A","B.Arch","B.B.A","B.C.A","B.Com","B.Des","B.Ed","B.El.Ed","B.Lib","B.P.Ed",
  "B.Pharma","B.Sc","B.Sc (Agriculture)","B.Sc (Nursing)","B.Tech","B.Voc",
  "BDS","BHMS","BPT","CA Foundation","D.Ed","D.Pharma","Diploma (Engineering)",
  "Diploma (Pharmacy)","DMLT","GNM","ITI","LLB","LLM","M.A","M.Arch","M.B.A",
  "M.C.A","M.Com","M.Des","M.Ed","M.Pharma","M.Sc","M.Tech","MBBS","MD","ME",
  "MDS","MPT","MS","Ph.D","Pharm.D"
].sort((a,b)=>a.localeCompare(b));

const departmentMap = {
  "B.Tech":"Engineering & Technology",
  "B.Sc":"Science & Mathematics",
  "B.Sc (Agriculture)":"Agriculture Sciences",
  "B.Sc (Nursing)":"Nursing & Healthcare",
  "B.Com":"Commerce & Accountancy",
  "B.B.A":"Business Administration",
  "B.C.A":"Computer Applications",
  "M.Tech":"Engineering & Technology",
  "M.Sc":"Science & Mathematics",
  "M.B.A":"Business Administration",
  "M.C.A":"Computer Applications",
  "M.Com":"Commerce & Accountancy",
  "MBBS":"Medical Sciences",
  "BDS":"Dental Sciences",
  "MDS":"Dental Sciences",
  "MD":"Medical Sciences",
  "MS":"Medical Sciences",
  "B.Pharma":"Pharmaceutical Sciences",
  "M.Pharma":"Pharmaceutical Sciences",
  "D.Pharma":"Pharmaceutical Sciences",
  "Pharm.D":"Pharmaceutical Sciences",
  "LLB":"Law",
  "LLM":"Law",
  "B.Ed":"Education",
  "M.Ed":"Education",
  "B.A":"Arts & Humanities",
  "M.A":"Arts & Humanities",
  "B.Arch":"Architecture & Planning",
  "M.Arch":"Architecture & Planning",
  "BPT":"Physiotherapy",
  "MPT":"Physiotherapy",
  "GNM":"Nursing & Healthcare",
  "DMLT":"Medical Lab Technology",
  "ITI":"Industrial Training",
  "Diploma (Engineering)":"Engineering & Technology",
  "Diploma (Pharmacy)":"Pharmaceutical Sciences",
  "Ph.D":"Research & Doctoral Studies",
  "CA Foundation":"Finance & Accountancy",
  "B.Des":"Design & Fine Arts",
  "M.Des":"Design & Fine Arts",
  "B.Voc":"Vocational Studies",
  "D.Ed":"Education",
  "B.El.Ed":"Education",
  "B.Lib":"Library Sciences",
  "B.P.Ed":"Physical Education"
};

const semesterCountMap = {
  "ITI":2,
  "D.Pharma":4,
  "D.Ed":4,
  "Diploma (Engineering)":4,
  "Diploma (Pharmacy)":4,
  "GNM":4,
  "DMLT":4,
  "B.A":6,
  "B.Com":6,
  "B.B.A":6,
  "B.C.A":6,
  "B.Sc":6,
  "B.Ed":6,
  "LLB":6,
  "B.Lib":6,
  "B.P.Ed":6,
  "B.Sc (Agriculture)":6,
  "B.Sc (Nursing)":6,
  "BPT":6,
  "B.Voc":6,
  "B.El.Ed":6,
  "CA Foundation":6,
  "B.Tech":8,
  "B.Pharma":8,
  "B.Arch":8,
  "B.Des":8,
  "BHMS":8,
  "Pharm.D":8,
  "MBBS":10,
  "BDS":10,
  "M.A":2,
  "M.Com":2,
  "M.B.A":2,
  "M.C.A":2,
  "M.Sc":2,
  "M.Ed":2,
  "LLM":2,
  "M.Des":2,
  "MPT":2,
  "M.Tech":4,
  "M.Pharma":4,
  "M.Arch":4,
  "MD":4,
  "MS":4,
  "MDS":4,
  "Ph.D":6
};

function initCourseDropdown() {
  const courseInput = document.getElementById("course");
  if (!courseInput) return;
  const custom = courseInput.closest('.custom-select');
  const dropdown = custom.querySelector('.select-dropdown');
  const searchInput = dropdown.querySelector('.search-input');
  const optionsList = dropdown.querySelector('.options-list');
  const departmentInput = document.getElementById('department');
  const semesterSelect = document.getElementById('semester');

  function buildOptions() {
    optionsList.innerHTML = '';
    courseList.forEach((c) => {
      const li = document.createElement('li');
      li.className = 'option';
      li.textContent = c;
      optionsList.appendChild(li);
    });
  }

  function openDropdown() {
    dropdown.classList.add('open');
    dropdown.setAttribute('aria-hidden', 'false');
    searchInput.value = '';
    filterOptions('');
    searchInput.focus();
  }

  function closeDropdown() {
    dropdown.classList.remove('open');
    dropdown.setAttribute('aria-hidden', 'true');
  }

  function filterOptions(q) {
    const query = q.trim().toLowerCase();
    Array.from(optionsList.children).forEach((li) => {
      const match = li.textContent.toLowerCase().includes(query);
      li.style.display = match ? '' : 'none';
    });
  }

  function populateSemesterFor(courseName) {
    // reset
    semesterSelect.innerHTML = '<option value="">Select Semester</option>';
    const count = semesterCountMap[courseName] || null;
    if (!count) return;
    for (let i = 1; i <= count; i++) {
      const opt = document.createElement('option');
      opt.value = `Semester ${i}`;
      opt.textContent = `Semester ${i}`;
      semesterSelect.appendChild(opt);
    }
  }

  function selectCourse(name) {
    courseInput.value = name;
    setFieldState(courseInput, true);
    closeDropdown();
    // department autofill
    if (departmentMap[name]) {
      departmentInput.value = departmentMap[name];
      departmentInput.readOnly = true;
      setFieldState(departmentInput, true);
    } else {
      departmentInput.value = '';
      departmentInput.readOnly = false;
      setFieldState(departmentInput, null);
    }
    // populate semester
    populateSemesterFor(name);
    // reset semester selection
    semesterSelect.value = '';
    setFieldState(semesterSelect, null);
  }

  buildOptions();

  courseInput.addEventListener('click', (e) => {
    e.stopPropagation();
    if (dropdown.classList.contains('open')) closeDropdown(); else openDropdown();
  });

  optionsList.addEventListener('click', (e) => {
    const li = e.target.closest('.option');
    if (li) selectCourse(li.textContent);
  });

  searchInput.addEventListener('input', (e) => filterOptions(e.target.value));

  // keyboard: Enter on focused option
  optionsList.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && document.activeElement.classList.contains('option')) {
      selectCourse(document.activeElement.textContent);
    }
  });

  document.addEventListener('click', (e) => {
    if (!custom.contains(e.target)) {
      closeDropdown();
    }
  });
}

function populateAdmissionYears() {
  const select = document.getElementById('admissionYear');
  if (!select) return;
  const thisYear = new Date().getFullYear();
  select.innerHTML = '<option value="">Select Year</option>';
  for (let y = thisYear; y >= 2015; y--) {
    const opt = document.createElement('option');
    opt.value = String(y);
    opt.textContent = String(y);
    select.appendChild(opt);
  }
}

function validateFile(input, maxSizeInMB, labelName) {
  const file = input.files[0];
  if (!file) {
    return { valid: false, message: `${labelName} is required.` };
  }

  const maxSizeBytes = maxSizeInMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return { valid: false, message: `${labelName} must be ${maxSizeInMB}MB or less.` };
  }

  const validTypes = ["image/jpeg", "image/png", "image/jpg"];
  if (!validTypes.includes(file.type)) {
    return { valid: false, message: `${labelName} must be JPG, JPEG, or PNG.` };
  }

  return { valid: true, message: "" };
}

function focusFirstInvalid() {
  const invalidInput = document.querySelector(
    ".field input.invalid, .field select.invalid, .field textarea.invalid, .field input[type='file'].invalid"
  );
  if (invalidInput) {
    invalidInput.focus();
  }
}

function validateRequiredField(input, message = "This field is required.") {
  if (!input.value || (typeof input.value === "string" && input.value.trim() === "")) {
    setFieldState(input, false, message);
    return false;
  }
  setFieldState(input, true);
  return true;
}

function validateCurrentStep() {
  let isValid = true;

  switch (currentStep) {
    case 1: {
      const firstName = document.getElementById("firstName");
      const lastName = document.getElementById("lastName");
      const dob = document.getElementById("dob");
      const gender = document.getElementById("gender");
      const bloodGroup = document.getElementById("bloodGroup");
      const category = document.getElementById("category");

      isValid = validateRequiredField(firstName, "First name is required.") && isValid;
      if (firstName.value && !validateName(firstName.value)) {
        setFieldState(firstName, false, "First name must contain only letters.");
        isValid = false;
      }

      isValid = validateRequiredField(lastName, "Last name is required.") && isValid;
      if (lastName.value && !validateName(lastName.value)) {
        setFieldState(lastName, false, "Last name must contain only letters.");
        isValid = false;
      }

      if (!dob.value) {
        setFieldState(dob, false, "Date of birth is required.");
        isValid = false;
      } else if (!validateAge(dob.value)) {
        setFieldState(dob, false, "Student age must be between 15 and 40.");
        isValid = false;
      } else {
        setFieldState(dob, true);
      }

      isValid = validateRequiredField(gender, "Please select your gender.") && isValid;
      isValid = validateRequiredField(bloodGroup, "Please select blood group.") && isValid;
      isValid = validateRequiredField(category, "Please select category.") && isValid;
      break;
    }
    case 2: {
      const email = document.getElementById("email");
      const mobile = document.getElementById("mobile");
      const address = document.getElementById("address");
      const city = document.getElementById("city");
      const state = document.getElementById("state");
      const pincode = document.getElementById("pincode");
      const country = document.getElementById("country");

      isValid = validateRequiredField(email, "Email is required.") && isValid;
      if (email.value && !validateEmail(email.value)) {
        setFieldState(email, false, "Please enter a valid email address.");
        isValid = false;
      }

      isValid = validateRequiredField(mobile, "Mobile number is required.") && isValid;
      if (mobile.value && !validateMobile(mobile.value)) {
        setFieldState(mobile, false, "Mobile number must be exactly 10 digits.");
        isValid = false;
      }

      isValid = validateRequiredField(address, "Address is required.") && isValid;
      if (address.value && address.value.trim().length < 10) {
        setFieldState(address, false, "Address must be at least 10 characters.");
        isValid = false;
      }

      isValid = validateRequiredField(pincode, "Pincode is required.") && isValid;
      if (pincode.value && !validatePincode(pincode.value)) {
        setFieldState(pincode, false, "Pincode must be exactly 6 digits.");
        isValid = false;
      }

      isValid = validateRequiredField(state, "State is required.") && isValid;
      if (state.value && !validateLettersOnly(state.value)) {
        setFieldState(state, false, "State must contain only letters.");
        isValid = false;
      }

      isValid = validateRequiredField(city, "City is required.") && isValid;
      if (city.value && !validateLettersOnly(city.value)) {
        setFieldState(city, false, "City must contain only letters.");
        isValid = false;
      }

      // Country validation - auto-filled for Indian pincodes
      isValid = validateRequiredField(country, "Country is required.") && isValid;
      if (country.value && !validateLettersOnly(country.value)) {
        setFieldState(country, false, "Please enter a valid country name");
        isValid = false;
      }
      break;
    }
    case 3: {
      const course = document.getElementById("course");
      const department = document.getElementById("department");
      const semester = document.getElementById("semester");
      const rollNumber = document.getElementById("rollNumber");
      const admissionYear = document.getElementById("admissionYear");

      isValid = validateRequiredField(course, "Course is required.") && isValid;
      isValid = validateRequiredField(department, "Department is required.") && isValid;
      isValid = validateRequiredField(semester, "Semester is required.") && isValid;
      isValid = validateRequiredField(rollNumber, "Roll number is required.") && isValid;
      if (rollNumber.value && !validateAlphanumeric(rollNumber.value)) {
        setFieldState(rollNumber, false, "Roll number must be alphanumeric.");
        isValid = false;
      }

      isValid = validateRequiredField(admissionYear, "Admission year is required.") && isValid;
      if (admissionYear.value && !validateAdmissionYear(admissionYear.value)) {
        setFieldState(admissionYear, false, "Enter a valid 4-digit admission year.");
        isValid = false;
      }
      break;
    }
    case 4: {
      const fatherName = document.getElementById("fatherName");
      const motherName = document.getElementById("motherName");
      const parentMobile = document.getElementById("parentMobile");
      const username = document.getElementById("username");
      const password = document.getElementById("password");
      const confirmPassword = document.getElementById("confirmPassword");

      isValid = validateRequiredField(fatherName, "Father name is required.") && isValid;
      if (fatherName.value && !validateLettersOnly(fatherName.value)) {
        setFieldState(fatherName, false, "Father name must contain only letters.");
        isValid = false;
      }

      isValid = validateRequiredField(motherName, "Mother name is required.") && isValid;
      if (motherName.value && !validateLettersOnly(motherName.value)) {
        setFieldState(motherName, false, "Mother name must contain only letters.");
        isValid = false;
      }

      isValid = validateRequiredField(parentMobile, "Parent mobile is required.") && isValid;
      if (parentMobile.value && !validateMobile(parentMobile.value)) {
        setFieldState(parentMobile, false, "Parent mobile must be exactly 10 digits.");
        isValid = false;
      }

      isValid = validateRequiredField(username, "Username is required.") && isValid;
      if (username.value && !validateUsername(username.value)) {
        setFieldState(username, false, "Username must be at least 4 alphanumeric characters.");
        isValid = false;
      }

      if (!password.value) {
        setFieldState(password, false, "Password is required.");
        isValid = false;
      } else if (!validatePassword(password.value)) {
        setFieldState(password, false, "Password must be at least 8 characters.");
        isValid = false;
      } else {
        setFieldState(password, true);
      }

      if (!confirmPassword.value) {
        setFieldState(confirmPassword, false, "Please confirm your password.");
        isValid = false;
      } else if (confirmPassword.value !== password.value) {
        setFieldState(confirmPassword, false, "Passwords do not match.");
        isValid = false;
      } else {
        setFieldState(confirmPassword, true);
      }
      break;
    }
    case 5: {
      const terms = document.getElementById("terms");
      const termsError = document.querySelector(".terms-error");

      if (!terms.checked) {
        termsError.textContent = "You must accept the terms and conditions.";
        isValid = false;
      } else {
        termsError.textContent = "";
      }
      break;
    }
    case 6: {
      const a1 = document.getElementById("securityA1");
      const a2 = document.getElementById("securityA2");
      const a3 = document.getElementById("securityA3");
      const a4 = document.getElementById("securityA4");

      [a1, a2, a3, a4].forEach((input) => {
        isValid = validateRequiredField(input, "Answer is required.") && isValid;
        if (input.value && input.value.trim().length < 3) {
          setFieldState(input, false, "Answer must be at least 3 characters.");
          isValid = false;
        }
      });
      break;
    }
    default:
      break;
  }

  return isValid;
}

function updateProgress() {
  const progress = (currentStep / stepPanels.length) * 100;
  progressFill.style.width = `${progress}%`;
  progressLabel.textContent = `Step ${currentStep} of ${stepPanels.length}`;
  progressPercent.textContent = `${Math.round(progress)}%`;

  stepIndicators.forEach((item, index) => {
    item.classList.remove("active", "complete");
    if (index + 1 < currentStep) {
      item.classList.add("complete");
    } else if (index + 1 === currentStep) {
      item.classList.add("active");
    }
  });
}

function showStep(step) {
  currentStep = step;
  stepPanels.forEach((panel) => {
    panel.classList.toggle("active", Number(panel.dataset.step) === currentStep);
  });
  updateProgress();
  updateReviewContent();

  prevBtn.style.display = currentStep === 1 ? "none" : "inline-flex";
  nextBtn.style.display = currentStep === stepPanels.length ? "none" : "inline-flex";
  registerBtn.style.display = currentStep === stepPanels.length ? "inline-flex" : "none";
}

function updateReviewContent() {
  const fullName = [
    document.getElementById("firstName").value,
    document.getElementById("lastName").value
  ].filter(Boolean).join(" ");

  reviewContent.innerHTML = `
    <div class="review-item"><strong>Student ID:</strong> ${document.getElementById("studentId").value}</div>
    <div class="review-item"><strong>Full Name:</strong> ${fullName || "Not provided"}</div>
    <div class="review-item"><strong>Email:</strong> ${document.getElementById("email").value || "Not provided"}</div>
    <div class="review-item"><strong>Mobile:</strong> ${document.getElementById("mobile").value || "Not provided"}</div>
    <div class="review-item"><strong>Course:</strong> ${document.getElementById("course").value || "Not provided"}</div>
    <div class="review-item"><strong>Department:</strong> ${document.getElementById("department").value || "Not provided"}</div>
    <div class="review-item"><strong>Username:</strong> ${document.getElementById("username").value || "Not provided"}</div>
  `;
}

function collectFormData() {
  const payload = {
    first_name: document.getElementById("firstName")?.value?.trim() || "",
    last_name: document.getElementById("lastName")?.value?.trim() || "",
    dob: document.getElementById("dob")?.value?.trim() || "",
    gender: document.getElementById("gender")?.value?.trim() || "",
    blood_group: document.getElementById("bloodGroup")?.value?.trim() || "",
    category: document.getElementById("category")?.value?.trim() || "",
    email: document.getElementById("email")?.value?.trim() || "",
    mobile: document.getElementById("mobile")?.value?.trim() || "",
    address: document.getElementById("address")?.value?.trim() || "",
    pincode: document.getElementById("pincode")?.value?.trim() || "",
    city: document.getElementById("city")?.value?.trim() || "",
    state: document.getElementById("state")?.value?.trim() || "",
    country: document.getElementById("country")?.value?.trim() || "",
    course: document.getElementById("course")?.value?.trim() || "",
    department: document.getElementById("department")?.value?.trim() || "",
    semester: document.getElementById("semester")?.value?.trim() || "",
    roll_number: document.getElementById("rollNumber")?.value?.trim() || "",
    admission_year: document.getElementById("admissionYear")?.value?.trim() || "",
    father_name: document.getElementById("fatherName")?.value?.trim() || "",
    mother_name: document.getElementById("motherName")?.value?.trim() || "",
    parent_mobile: document.getElementById("parentMobile")?.value?.trim() || "",
    username: document.getElementById("username")?.value?.trim() || "",
    password: document.getElementById("password")?.value || "",
    security_q1: "What is the name of your first school?",
    security_a1: document.getElementById("securityA1")?.value?.trim() || "",
    security_q2: "What is your mother's maiden name?",
    security_a2: document.getElementById("securityA2")?.value?.trim() || "",
    security_q3: "What was the name of your childhood best friend?",
    security_a3: document.getElementById("securityA3")?.value?.trim() || "",
    security_q4: "What is the name of your hometown?",
    security_a4: document.getElementById("securityA4")?.value?.trim() || "",
  };

  Object.keys(payload).forEach((key) => {
    if (payload[key] === undefined || payload[key] === null) {
      payload[key] = "";
    }
  });

  return payload;
}

function showModal() {
  successModal.classList.add("show");
  successModal.setAttribute("aria-hidden", "false");
}

function hideModal() {
  successModal.classList.remove("show");
  successModal.setAttribute("aria-hidden", "true");
}

function simulateLoading() {
  registerBtn.classList.add("is-loading");
  registerBtn.disabled = true;
  const text = registerBtn.querySelector(".btn-text");
  text.textContent = "Processing...";
}

function stopLoading() {
  registerBtn.classList.remove("is-loading");
  registerBtn.disabled = false;
  registerBtn.querySelector(".btn-text").textContent = "Register";
}

function nextStep() {
  if (validateCurrentStep()) {
    if (currentStep < stepPanels.length) {
      showStep(currentStep + 1);
    }
  } else {
    focusFirstInvalid();
  }
}

function previousStep() {
  if (currentStep > 1) {
    showStep(currentStep - 1);
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  if (!validateCurrentStep()) {
    focusFirstInvalid();
    return;
  }

  simulateLoading();

  try {
    const payload = collectFormData();
    console.log('Collected formData before send:', payload);
    console.log('Submitting registration payload:', payload);

    const missingRequiredFields = ['first_name', 'last_name', 'email', 'mobile', 'username', 'password']
      .filter((field) => !payload[field] || String(payload[field]).trim() === '');

    if (missingRequiredFields.length > 0) {
      throw new Error(`Missing required fields: ${missingRequiredFields.join(', ')}`);
    }

    const response = await fetch('/api/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json().catch(() => ({ success: false, message: 'Invalid server response' }));

    if (!response.ok) {
      throw new Error(result.message || 'Registration failed');
    }

    console.log('Registration successful:', result);
    showModal();
    form.reset();
    setStudentId();
    document.querySelectorAll('.field input, .field select, .field textarea').forEach((input) => {
      input.classList.remove('valid', 'invalid', 'has-value');
    });
    document.querySelectorAll('.error-message').forEach((el) => {
      el.textContent = '';
    });
    document.querySelector('.terms-error').textContent = '';
    strengthBar.style.width = '0%';
    strengthBar.style.background = '#e3e8f0';
    strengthText.textContent = 'Password strength';

    const departmentInput = document.getElementById('department');
    const courseInput = document.getElementById('course');
    const semesterSelect = document.getElementById('semester');
    const admissionYearSelect = document.getElementById('admissionYear');
    if (departmentInput) {
      departmentInput.readOnly = false;
      departmentInput.value = '';
    }
    if (courseInput) courseInput.value = '';
    if (semesterSelect) semesterSelect.innerHTML = '<option value="">Select Semester</option>';
    if (admissionYearSelect) populateAdmissionYears();

    showStep(1);

    const successMessage = result.student_id
      ? `Registration successful. Student ID: ${result.student_id}`
      : 'Registration successful.';
    const modalTitle = document.getElementById('modalTitle');
    const modalMessage = successModal.querySelector('p');
    if (modalTitle) modalTitle.textContent = 'Registration Completed';
    if (modalMessage) modalMessage.textContent = successMessage;
  } catch (error) {
    console.error('Registration error:', error);
    const modalTitle = document.getElementById('modalTitle');
    const modalMessage = successModal.querySelector('p');
    if (modalTitle) modalTitle.textContent = 'Registration Failed';
    if (modalMessage) modalMessage.textContent = error.message || 'Unable to complete registration. Please try again.';
    showModal();
  } finally {
    stopLoading();
  }
}

function handleReset(event) {
  event.preventDefault();
  form.reset();
  setStudentId();
  document.querySelectorAll(".field input, .field select, .field textarea").forEach((input) => {
    input.classList.remove("valid", "invalid", "has-value");
  });
  document.querySelectorAll(".error-message").forEach((el) => {
    el.textContent = "";
  });
  document.querySelector(".terms-error").textContent = "";
  strengthBar.style.width = "0%";
  strengthBar.style.background = "#e3e8f0";
  strengthText.textContent = "Password strength";
  // reset course-related fields
  const departmentInput2 = document.getElementById('department');
  const courseInput2 = document.getElementById('course');
  const semesterSelect2 = document.getElementById('semester');
  const admissionYearSelect2 = document.getElementById('admissionYear');
  if (departmentInput2) {
    departmentInput2.readOnly = false;
    departmentInput2.value = '';
  }
  if (courseInput2) courseInput2.value = '';
  if (semesterSelect2) semesterSelect2.innerHTML = '<option value="">Select Semester</option>';
  if (admissionYearSelect2) populateAdmissionYears();
  showStep(1);
}

function togglePasswordVisibility(button) {
  const targetId = button.getAttribute("data-target");
  const input = document.getElementById(targetId);
  const icon = button.querySelector("i");

  if (input.type === "password") {
    input.type = "text";
    icon.classList.remove("fa-eye");
    icon.classList.add("fa-eye-slash");
  } else {
    input.type = "password";
    icon.classList.remove("fa-eye-slash");
    icon.classList.add("fa-eye");
  }
}

function addFloatingClass() {
  document.querySelectorAll(".field input, .field select, .field textarea").forEach((input) => {
    const syncValue = () => {
      input.classList.toggle("has-value", input.value.trim() !== "");
      if (input.id === "password") {
        updatePasswordStrength();
      }
      setFieldState(input, null);
    };

    input.addEventListener("input", syncValue);
    input.addEventListener("change", syncValue);
  });
}

function handleKeyboardNavigation(event) {
  if (event.key === "Enter") {
    const currentInput = event.target;
    const inputs = Array.from(document.querySelectorAll(".field input:not([type='file']), .field select, .field textarea"));
    const index = inputs.indexOf(currentInput);
    if (index !== -1 && index < inputs.length - 1) {
      event.preventDefault();
      inputs[index + 1].focus();
    }
  }
}

window.addEventListener("DOMContentLoaded", () => {
  setStudentId();
  addFloatingClass();
  updatePasswordStrength();
  initCourseDropdown();
  populateAdmissionYears();
  showStep(1);

  form.addEventListener("submit", handleSubmit);
  resetBtn.addEventListener("click", handleReset);
  modalOkBtn.addEventListener("click", hideModal);
  prevBtn.addEventListener("click", previousStep);
  nextBtn.addEventListener("click", nextStep);

  document.querySelectorAll(".toggle-password").forEach((button) => {
    button.addEventListener("click", () => togglePasswordVisibility(button));
  });

  // Auto-fill city/state/country from pincode (India) using postalpincode API
  const pincodeInput = document.getElementById("pincode");
  const stateInput = document.getElementById("state");
  const cityInput = document.getElementById("city");
  const countryInput = document.getElementById("country");

  let pincodeFetchController = null;

  pincodeInput && pincodeInput.addEventListener("input", (e) => {
    const val = e.target.value.trim();

    // If less than 6 digits, clear previous auto-fill and do nothing
    if (!/^\d{6}$/.test(val)) {
      setFieldState(pincodeInput, null);
      if (stateInput) {
        stateInput.readOnly = false;
        stateInput.value = "";
        setFieldState(stateInput, null);
      }
      if (cityInput) {
        cityInput.readOnly = false;
        cityInput.value = "";
        setFieldState(cityInput, null);
      }
      if (countryInput) {
        countryInput.readOnly = false;
        countryInput.value = "";
        setFieldState(countryInput, null);
      }
      return;
    }

    // exactly 6 digits - call API
    const pincode = val;
    const url = `https://api.postalpincode.in/pincode/${pincode}`;

    if (pincodeFetchController) {
      pincodeFetchController.abort();
    }
    pincodeFetchController = new AbortController();

    fetch(url, { signal: pincodeFetchController.signal })
      .then((res) => res.json())
      .then((data) => {
        if (!Array.isArray(data) || data.length === 0) {
          throw new Error("Invalid response");
        }
        const entry = data[0];
        if (entry.Status !== "Success" || !entry.PostOffice || entry.PostOffice.length === 0) {
          throw new Error("Not found");
        }
        const po = entry.PostOffice[0];
        const stateName = po.State || "";
        const cityName = po.Block || po.District || "";

        if (stateInput) {
          stateInput.value = stateName;
          stateInput.readOnly = true;
          setFieldState(stateInput, true);
        }
        if (cityInput) {
          cityInput.value = cityName;
          cityInput.readOnly = true;
          setFieldState(cityInput, true);
        }
        if (countryInput) {
          countryInput.value = "India";
          countryInput.readOnly = true;
          setFieldState(countryInput, true);
        }
        setFieldState(pincodeInput, true);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setFieldState(pincodeInput, false, "Invalid pincode, please check and try again");
        if (stateInput) {
          stateInput.value = "";
          stateInput.readOnly = false;
        }
        if (cityInput) {
          cityInput.value = "";
          cityInput.readOnly = false;
        }
        if (countryInput) {
          countryInput.value = "";
          countryInput.readOnly = false;
        }
      })
      .finally(() => {
        pincodeFetchController = null;
      });
  });

  document.querySelectorAll(".field input, .field select, .field textarea").forEach((input) => {
    input.addEventListener("keydown", handleKeyboardNavigation);
  });

  document.addEventListener("click", (event) => {
    if (event.target === successModal) {
      hideModal();
    }
  });
});