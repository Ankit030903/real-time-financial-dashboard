export const loginWithGoogle = () => {
  window.location.href = "http://127.0.0.1:8000/auth/google/login";
};

export const logout = () => {
  localStorage.removeItem("token");
  window.location.href = "/login";
};




