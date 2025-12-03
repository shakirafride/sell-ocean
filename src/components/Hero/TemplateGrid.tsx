"use client";
import React from "react";
import TemplateCard from "./TemplateCard";

const TemplateGrid = ({ templates }) => (
  <div className="px-8 py-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
    {templates.map((template) => (
      <TemplateCard key={template.id} template={template} />
    ))}
  </div>
);

export default TemplateGrid;
