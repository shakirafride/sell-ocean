"use client";
import React, { useState } from "react";
import { Heart } from "lucide-react";

const TemplateCard = ({ template }) => {
  const [liked, setLiked] = useState(false);

  return (
    <div className="group bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden">
      <div className={`relative h-48 bg-gradient-to-br ${template.gradient} p-4`}>
        <button
          onClick={() => setLiked(!liked)}
          className="absolute top-4 right-4 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition z-10"
        >
          <Heart size={20} className={liked ? "fill-red-500 text-red-500" : "text-gray-400"} />
        </button>

        <div className="bg-white rounded-lg shadow-xl h-full p-3 flex items-center justify-center">
          <div className="text-center">
            <div className="w-20 h-20 mx-auto bg-gradient-to-br from-purple-400 to-blue-500 rounded-lg mb-2"></div>
            <div className="space-y-1">
              <div className="h-2 bg-gray-200 rounded w-24 mx-auto"></div>
              <div className="h-2 bg-gray-200 rounded w-16 mx-auto"></div>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4">
        <h3 className="font-bold text-gray-800 mb-2">{template.title}</h3>
        <div className="flex items-center justify-between">
          <span
            className={`text-xs px-3 py-1 rounded-full ${
              template.badge === "WordPress Theme" ? "bg-cyan-100 text-cyan-700" : "bg-pink-100 text-pink-700"
            }`}
          >
            {template.badge}
          </span>
          <span className={`font-bold text-lg ${template.price === "Free" ? "text-green-500" : "text-purple-600"}`}>
            {template.price}
          </span>
        </div>
      </div>
    </div>
  );
};

export default TemplateCard;
