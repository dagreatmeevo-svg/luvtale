const authForm = document.querySelector("[data-auth-form]");
const authEmail = document.querySelector("[data-auth-email]");
const authStatus = document.querySelector("[data-auth-status]");
const supabaseClient = window.createLuvtaleSupabase?.();

function setAuthStatus(message, isError = false) {
  if (!authStatus) return;
  authStatus.textContent = message;
  authStatus.classList.toggle("is-error", isError);
}

async function hydrateAuth() {
  if (!supabaseClient) {
    setAuthStatus("تعذر الاتصال بإعدادات Supabase. يمكنك الدخول كتجربة محلية الآن.", true);
    return;
  }

  const { data } = await supabaseClient.auth.getSession();
  if (data.session) {
    setAuthStatus("أنت مسجل الدخول بالفعل. يمكنك فتح الاستوديو الآن.");
  }
}

authForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!supabaseClient) {
    setAuthStatus("إعدادات Supabase غير متاحة حاليا.", true);
    return;
  }

  const email = authEmail?.value.trim();
  if (!email) {
    setAuthStatus("اكتب بريدك الإلكتروني أولا.", true);
    return;
  }

  const { error } = await supabaseClient.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: new URL("builder.html", window.location.href).href,
    },
  });

  if (error) {
    setAuthStatus(error.message, true);
    return;
  }

  setAuthStatus("تم إرسال رابط الدخول. افتح بريدك ثم ارجع إلى الاستوديو.");
});

hydrateAuth();
