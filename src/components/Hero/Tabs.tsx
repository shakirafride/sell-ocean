"use client";
import React from "react";

const Tabs = ({ tabs, activeTab, setActiveTab }) => (
  <div className="px-8 py-6 flex items-center justify-between mb-6">
    <h2 className="text-xl font-bold text-gray-800">Template Categories</h2>
    <div className="flex gap-6">
      {tabs.map((tab) => (
        <button
          key={tab}
          onClick={() => setActiveTab(tab)}
          className={`text-sm font-medium transition pb-1 ${
            activeTab === tab
              ? "text-purple-600 border-b-2 border-purple-600"
              : "text-gray-500 hover:text-gray-700"
          }`}
        >
          {tab}
        </button>
      ))}
    </div>
  </div>
);

export default Tabs;
