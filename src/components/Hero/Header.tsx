"use client";
import React from "react";
import { Search, Bell, ChevronDown, User } from "lucide-react";

const Header = ({ categories }) => (
  <header className="bg-white/60 backdrop-blur-md shadow-sm sticky top-0 z-10">
    <div className="px-8 py-4 flex items-center justify-between">
      <h1 className="text-2xl font-bold text-gray-800">Home</h1>

      <div className="flex-1 max-w-xl mx-8">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search templates, themes, plugins..."
            className="w-full pl-12 pr-4 py-3 rounded-full bg-white shadow-md border border-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button className="p-2 hover:bg-gray-100 rounded-full transition">
          <Bell size={20} className="text-gray-600" />
        </button>
        <div className="flex items-center gap-2 cursor-pointer">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
            <User size={20} className="text-white" />
          </div>
          <ChevronDown size={16} className="text-gray-600" />
        </div>
      </div>
    </div>

    {/* Category Pills */}
    <div className="px-8 pb-4 flex gap-3 overflow-x-auto">
      {categories.map((cat, idx) => (
        <button
          key={idx}
          className={`px-5 py-2 rounded-full text-sm font-medium whitespace-nowrap transition shadow-md ${
            idx === 0
              ? "bg-blue-500 text-white"
              : idx === 1
              ? "bg-purple-500 text-white"
              : idx === 2
              ? "bg-yellow-400 text-white"
              : idx === 3
              ? "bg-pink-400 text-white"
              : idx === 4
              ? "bg-green-400 text-white"
              : "bg-indigo-500 text-white"
          }`}
        >
          {cat}
        </button>
      ))}
    </div>
  </header>
);

export default Header;
