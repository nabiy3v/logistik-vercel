import React, { useState } from "react";
import { pb } from "../../pocketbase";
import { useNavigate } from "react-router-dom";

const Login: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
        await pb.collection('users').authWithPassword(email, password);
        navigate('/cars');
    } catch (error: any) {
      console.error("Login failed: ", error.message);
      alert("email yoki password notogri");
    }

    console.log("Email:", email);
    console.log("Password:", password);
  };

  const toRegister = () => {
    navigate('/register')
  }

  return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-full max-w-md p-8 rounded-lg border">
        <h2 className="text-2xl font-bold mb-2 text-center">Login</h2>
        <form onSubmit={handleSubmit} className="flex flex-col">
          <label className="mb-2 font-medium">Email</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mb-4 px-3 py-2 border rounded"
            required
          />

          <label className="mb-2 font-medium">Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mb-6 px-3 py-2 border rounded"
            required
          />

          <button
            className="w-full py-2 bg-blue-500 text-white rounded cursor-pointer"
          >
            Login
          </button>
        </form>
        <button className="bg-gray-600 p-2 rounded text-white mt-2" onClick={toRegister}>Register</button>
      </div>
    </div>
  );
};

export default Login;
