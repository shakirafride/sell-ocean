"use client";
import React from "react";
import { Home, FileText, Grid, Pencil, Puzzle, Code, Heart, ShoppingBag, User } from "lucide-react";

const Sidebar = () => {
  const SidebarItem = ({ icon, label, active = false }) => (
    <div className={`flex flex-col items-center gap-1 cursor-pointer transition ${active ? "text-blue-600" : "text-gray-500 hover:text-gray-700"}`}>
      {icon}
      <span className="text-xs font-medium">{label}</span>
    </div>
  );

  return (
    <aside className="w-32 bg-white/80 backdrop-blur-sm shadow-lg flex flex-col items-center py-6">
      <div className="w-12 h-12 bg-gradient-to-br from-cyan-400 to-blue-600 rounded-2xl flex items-center justify-center mb-8 shadow-lg">
        <span className="text-white font-bold text-xl">C</span>
      </div>

      <nav className="flex flex-col gap-6 flex-1">
        <SidebarItem icon={<Home size={20} />} label="Home" active />
        <SidebarItem icon={<FileText size={20} />} label="Templates" />
        <SidebarItem icon={<Grid size={20} />} label="Categories" />
        <SidebarItem icon={<Pencil size={20} />} label="Themes" />
        <SidebarItem icon={<Puzzle size={20} />} label="Plugins" />
        <SidebarItem icon={<Code size={20} />} label="Source Codes" />
        <SidebarItem icon={<Heart size={20} />} label="Favorites" />
        <SidebarItem icon={<ShoppingBag size={20} />} label="Purchases" />
      </nav>

      <div className="mt-auto text-center">
        <div className="w-10 h-10 mx-auto rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
          <User size={20} className="text-white" />
        </div>
        <p className="text-xs text-gray-600 mt-2">Profile</p>
      </div>
    </aside>
  );
};

export default Sidebar;
