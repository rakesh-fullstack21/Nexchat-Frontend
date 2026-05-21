import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async () => {
    setError("");
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Kuch galat ho gaya");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a0f] px-4">
      <div className="w-full max-w-md">

        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-400 text-3xl mb-4">⚡</div>
          <h1 className="text-3xl font-bold text-white">NexChat</h1>
          <p className="text-[#44445a] mt-1 text-sm">Account banao aur chat shuru karo</p>
        </div>

        <div className="bg-[#111118] border border-[#1e1e2e] rounded-2xl p-8">
          <h2 className="text-white font-semibold text-lg mb-6">Register karo</h2>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl px-4 py-3 mb-4">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="text-[#6b7280] text-sm mb-1 block">Naam</label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Apna naam likho"
                className="w-full bg-[#16162a] border border-[#1e1e38] text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
            <div>
              <label className="text-[#6b7280] text-sm mb-1 block">Email</label>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="email@example.com"
                className="w-full bg-[#16162a] border border-[#1e1e38] text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
            <div>
              <label className="text-[#6b7280] text-sm mb-1 block">Password</label>
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                placeholder="••••••••"
                className="w-full bg-[#16162a] border border-[#1e1e38] text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-semibold rounded-xl py-3 text-sm transition-all disabled:opacity-50 mt-2"
            >
              {loading ? "Account ban raha hai..." : "Register karo →"}
            </button>
          </div>

          <p className="text-center text-[#44445a] text-sm mt-6">
            Pehle se account hai?{" "}
            <Link to="/login" className="text-indigo-400 hover:text-indigo-300 font-medium">
              Login karo
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}