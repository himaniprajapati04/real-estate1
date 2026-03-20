import { createContext, useContext, useState } from "react";
import axios from "axios";

/* ══════════════════════════════════════════════════════════════
   PropertyModalContext — manages which property is open in modal
   openProperty(id) → fetches from API → sets selectedProperty
══════════════════════════════════════════════════════════════ */

const PropertyModalContext = createContext(null);

export function PropertyModalProvider({ children }) {
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [loading, setLoading] = useState(false);

  // Call this from any card: openProperty(property.id)
  async function openProperty(id) {
    if (!id) return;
    setLoading(true);
    try {
      const res = await axios.get(`http://localhost:5000/property/${id}`);
      // res.data = { property, details, images, amenities, videos }
      setSelectedProperty(res.data);
    } catch (err) {
      console.error("Failed to open property modal:", err);
    } finally {
      setLoading(false);
    }
  }

  function closeProperty() {
    setSelectedProperty(null);
  }

  return (
    <PropertyModalContext.Provider value={{
      selectedProperty,
      setSelectedProperty,
      openProperty,
      closeProperty,
      loading,
    }}>
      {children}
    </PropertyModalContext.Provider>
  );
}

export function usePropertyModal() {
  const ctx = useContext(PropertyModalContext);
  if (!ctx) throw new Error("usePropertyModal must be used inside PropertyModalProvider");
  return ctx;
}