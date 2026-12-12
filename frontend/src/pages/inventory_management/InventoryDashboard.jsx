import React from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import "../../styles/auth/inventory.css";

const dashboardCards = [
  {
    num: 1,
    title: "Add Stock",
    description: "Goods and materials are sourced from main stock.",
    icon: "🛒",
    to: "/inventory/add-stock",
  },
  {
    num: 2,
    title: "Finished Products",
    description: "Finished goods are manufactured to be sold.",
    icon: "🏭",
    to: "/inventory/finished-products",
  },
  {
    num: 3,
    title: "Raw Materials",
    description: "Raw Materials and its details like suppliers",
    icon: "📈",
    to: "/inventory/raw-materials",
  },
  {
    num: 4,
    title: "Warehouse Management",
    description: "To keep raw materials and finished goods in warehouses.",
    icon: "📋",
    to: "/inventory/warehouse",
  },
  {
    num: 5,
    title: "Delivery",
    description: "Delivery products can be track.",
    icon: "🚚",
    to: "/inventory/delivery",
  },
];

export default function InventoryDashboard({ showCards = true }) {
  const navigate = useNavigate();

  if (!showCards) {
    return (
      <div className="inv-page-shell">
        <Navbar />
        <div
          className="inventory-empty-canvas"
          aria-label="Inventory workspace"
        />
      </div>
    );
  }

  return (
    <div className="inv-page-shell">
      <Navbar />
      <div className="inv-dash-wrapper">
        <div className="inv-dash-grid">
          {dashboardCards.map((card) => (
            <div
              key={card.num}
              className="inv-dash-card"
              onClick={() => navigate(card.to)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  navigate(card.to);
                }
              }}
            >
              <div className="inv-dash-badge">{card.num}</div>
              <div className="inv-dash-title">{card.title}</div>
              <div className="inv-dash-desc">{card.description}</div>
              <div className="inv-dash-icon">{card.icon}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}