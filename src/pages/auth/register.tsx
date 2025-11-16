import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { pb } from "../../pocketbase";

const Register: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      alert("password va confirm password mos kemaypti");
      return;
    }

    try {
      await pb.collection("users").create({
        email,
        password,
        passwordConfirm: confirmPassword,
      });

      alert("register dan otdingiz");
      navigate("/cars");
    } catch (error: any) {
      console.error("Register failed: ", error.message);
      alert("Register failed: " + error.message);
    }
  };

  const toLogin = () => {
    navigate('/login')
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-8 bg-white rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold mb-6 text-center">Register</h2>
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
            className="mb-4 px-3 py-2 border rounded"
            required
          />

          <label className="mb-2 font-medium">Confirm Password</label>
          <input
            type="password"
            placeholder="Confirm your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mb-6 px-3 py-2 border rounded"
            required
          />

          <button
            type="submit"
            className="w-full py-2 bg-blue-500 text-white rounded"
          >
            Register
          </button>


        </form>
          <button className="bg-gray-600 p-2 rounded text-white mt-2" onClick={toLogin}>login</button>
      </div>
    </div>
  );
};

export default Register;
