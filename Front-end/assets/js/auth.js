import { supabase } from "./supabaseClient.js";

const loginForm = document.querySelector("#loginForm");
const signupForm = document.querySelector("#signupForm");

const params = new URLSearchParams(window.location.search);

function getSafeRedirect() {
    const next = params.get("next");

    const allowed = [
        "library.html",
        "discover.html"
    ];

    return allowed.includes(next) ? next : "library.html";
}

// SIGN UP
if (signupForm) {
    signupForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = signupForm.querySelector('[name="email"]').value;
        const password = signupForm.querySelector('[name="password"]').value;

        const { data, error } = await supabase.auth.signUp({
            email,
            password
        });

        if (error) {
            alert(error.message);
            return;
        }

        alert("Account created. Check your email if confirmation is required.");

        console.log(data);
    });
}

// LOGIN
if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = loginForm.querySelector('[name="email"]').value;
        const password = loginForm.querySelector('[name="password"]').value;

        const { error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            alert(error.message);
            return;
        }

        window.location.href = getSafeRedirect();
    });
}

// GOOGLE LOGIN
window.loginWithGoogle = async function () {
    const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
            redirectTo: window.location.origin + "/library.html"
        }
    });

    if (error) {
        alert(error.message);
    }
};

// LOGOUT
window.logoutUser = async function () {
    const { error } = await supabase.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    window.location.href = "index.html";
};

// FORGOT PASSWORD
window.resetPassword = async function (email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + "/reset-password.html"
    });

    if (error) {
        alert(error.message);
        return;
    }

    alert("Password recovery instructions sent to your email.");
};