const form = document.getElementById("myForm");

const firstName = document.getElementById("firstName");
const lastName = document.getElementById("lastname");
const email = document.getElementById("email");
const password = document.getElementById("password");
const confirmPassword = document.getElementById("confirmPassword");

const successMsg = document.getElementById("successMsg");

firstName.addEventListener("input", () => {
    firstName.value = firstName.value.replace(/[^A-Za-z]/g, "");

    if(firstName.value.length > 0){
        firstName.value =
        firstName.value.charAt(0).toUpperCase() +
        firstName.value.slice(1);
    }
});

lastName.addEventListener("input", () => {
    lastName.value =
        lastName.value.charAt(0).toUpperCase() +
        lastName.value.slice(1);
});

form.addEventListener("submit", function (e) {

    e.preventDefault();

    let isValid = true;

    successMsg.innerText = "";

    if (!/^[A-Za-z]+$/.test(firstName.value)) {

        setError(firstName, "Only alphabets allowed");
        isValid = false;

    } else {

        setSuccess(firstName);

    }

    if (!/^[A-Za-z]+$/.test(lastName.value)) {

        setError(lastName, "Only alphabets allowed");
        isValid = false;

    } else {

        setSuccess(lastName);

    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {

        setError(email, "Enter valid email");
        isValid = false;

    } else {

        setSuccess(email);

    }

   if (
    password.value.includes(" ") ||
    password.value.length < 6 ||
    password.value.length > 12
) {

    setError(
        password,
        "Password must be 6-12 characters and no spaces allowed"
    );

    isValid = false;

} else {

    setSuccess(password);

}

 if (
    confirmPassword.value.includes(" ") ||
    confirmPassword.value !== password.value ||
    confirmPassword.value === ""
) {

    setError(
        confirmPassword,
        "Passwords do not match or spaces are not allowed"
    );

    isValid = false;

} else {

    setSuccess(confirmPassword);

}  

    if (isValid) {

        successMsg.style.color = "green";
        successMsg.innerText = "🎉 Form Submitted Successfully";

    }

});


function setError(input, message) {

    input.classList.add("error");
    input.classList.remove("success");

    let errorElement;

    if (input.parentElement.classList.contains("password-box")) {

        errorElement = input.parentElement.querySelector("small");

    } else {

        errorElement = input.nextElementSibling;

    }

    errorElement.innerText = message;
}


function setSuccess(input) {

    input.classList.add("success");
    input.classList.remove("error");

    let errorElement;

    if (input.parentElement.classList.contains("password-box")) {

        errorElement = input.parentElement.querySelector("small");

    } else {

        errorElement = input.nextElementSibling;

    }

    errorElement.innerText = "";
}


function togglePassword(id, icon) {

    let input = document.getElementById(id);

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
password.addEventListener("input", () => {

    if (password.value.includes(" ")) {

        setError(password, "Spaces are not allowed");

    } else {

        setSuccess(password);

    }

});


confirmPassword.addEventListener("input", () => {

    if (confirmPassword.value.includes(" ")) {

        setError(confirmPassword, "Spaces are not allowed");

    } else {

        setSuccess(confirmPassword);

    }

});