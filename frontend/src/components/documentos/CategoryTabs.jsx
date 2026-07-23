import React from 'react';

const CategoryTabs = ({ categories, activeCategory, onChange }) => {
  return (
    <nav className="categories-horizontal-bar">
      {categories.map((category) => (
        <button
          key={category.key}
          className={`category-tab-horizontal ${activeCategory === category.key ? 'active' : ''}`}
          onClick={() => onChange(category.key)}
        >
          {category.label}
        </button>
      ))}
    </nav>
  );
};

export default CategoryTabs;
