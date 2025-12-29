import { logout } from "../auth/auth.service";

export default function Navbar() {
  return (
    <div style={{
      height: "60px",
      background: "#111827",
      color: "white",
      display: "flex",
      justifyContent: "space-between",
      padding: "0 20px",
      alignItems: "center"
    }}>
      <h3>📊 FinTrade</h3>

      <button onClick={logout}>Logout</button>
    </div>
  );
}

