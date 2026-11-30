import { PageHeader } from '../../../components/UI/AppUI';
import React from "react";
import { Link, NavLink } from "react-router-dom";
import { BarChart3, Boxes, ClipboardList, Plus, Store } from "lucide-react";
import { useCommerceUser } from "../auth/useCommerceUser";

const navItems = [
  { to: "/vendor/dashboard", label: "Dashboard", icon: BarChart3 },
  { to: "/vendor/products", label: "Products", icon: Boxes },
  { to: "/vendor/orders", label: "Orders", icon: ClipboardList },
  { to: "/vendor/store", label: "Store", icon: Store },
  { to: "/vendor/products/new", label: "Add", icon: Plus },
];

const SellerShell = ({ children, title, eyebrow, action }) => {
  const { vendor } = useCommerceUser();

  return (
    <div className="min-h-screen bg-[#f7f4ff] px-4 py-5 pb-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <PageHeader eyebrow={eyebrow || vendor?.businessName || 'Pawppy Seller'} icon={Store} title={title} description="Manage your Pawppy store, catalog, inventory and product pages from one workspace." action={action}>
          <div className="flex gap-2 overflow-x-auto border-t border-violet-100 px-4 py-3 sm:px-6">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition ${
                      isActive ? "bg-white text-[#20164d]" : "bg-white/70 text-violet-700 hover:bg-white/15"
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              );
            })}
            <Link
              to="/vendor/status"
              className="inline-flex shrink-0 items-center rounded-full bg-white/70 px-4 py-2 text-sm font-bold text-violet-700 hover:bg-white/15"
            >
              Compliance
            </Link>
          </div>
        </PageHeader>
        {children}
      </div>
    </div>
  );
};

export default SellerShell;
