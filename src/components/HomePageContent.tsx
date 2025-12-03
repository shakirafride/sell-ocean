"use client";

import React, { useState } from "react";
import Sidebar from "./Hero/sidebar";
import Header from "./Hero/Header";
import Tabs from "./Hero/Tabs";
import TemplateGrid from "./Hero/TemplateGrid";


const HomePageContent = () => {
  const [activeTab, setActiveTab] = useState("Popular");

  const categories = [
    "E-commerce Themes",
    "Portfolio Themes",
    "UI Kits",
    "Mobile Apps",
    "Admin Dashboards",
    "WordPress Themes",
  ];

  const tabs = ["Popular", "Trending", "New", "Free", "Paid"];

  const templates = [
    { id: 1, title: "Commerce Theme", badge: "WordPress Theme", price: "$29", gradient: "from-pink-200 to-blue-300" },
    { id: 2, title: "Portfolio Theme", badge: "WordPress Theme", price: "Free", gradient: "from-purple-300 to-blue-300" },
    { id: 3, title: "WordPress Theme", badge: "WordPress Theme", price: "$29", gradient: "from-purple-400 to-blue-400" },
    { id: 4, title: "Business Theme", badge: "WordPress Theme", price: "$29", gradient: "from-yellow-200 to-green-300" },
    { id: 5, title: "WordPress Theme", badge: "UI Kit", price: "$29", gradient: "from-purple-300 to-blue-400" },
    { id: 6, title: "App Axi Theme", badge: "UI Kit", price: "Free", gradient: "from-teal-200 to-green-300" },
    { id: 7, title: "WordPress Theme", badge: "UI Kit", price: "$59", gradient: "from-pink-200 to-purple-300" },
    { id: 8, title: "Ecommerce Theme", badge: "UI Kit", price: "Free", gradient: "from-blue-300 to-blue-500" },
  ];

  return (
    <div className="flex h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <Header categories={categories} />
        <Tabs tabs={tabs} activeTab={activeTab} setActiveTab={setActiveTab} />
        <TemplateGrid templates={templates} />
      </main>
    </div>
  );
};

export default HomePageContent;
