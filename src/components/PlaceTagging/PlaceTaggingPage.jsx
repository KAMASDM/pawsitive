import { PageHeader } from '../UI/AppUI';
import React, { useState, useEffect, lazy, Suspense } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FiArrowLeft, FiMapPin } from "react-icons/fi";
import PlaceTagging from "./PlaceTagging";

const TaggedPlacesMap = lazy(() => import("./TaggedPlacesMap"));

export default function PlaceTaggingPage() {
  const navigate = useNavigate();
  const [userLocation, setUserLocation] = useState(null);
  const [showTagModal, setShowTagModal] = useState(false);

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {}
    );
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-violet-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6">
        <button onClick={() => navigate(-1)} className="app-text-button mb-3"><FiArrowLeft size={16} />Back</button>
        <PageHeader eyebrow="Good places, shared by pet people" title="Pet-Friendly Places" description="Discover and share pet-friendly spots in your area: parks, cafes, vets, groomers and more." action={<button onClick={() => setShowTagModal(true)} className="app-button"><FiMapPin size={16} />Tag a Place</button>} />
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >

          <Suspense
            fallback={
              <div className="w-full h-96 bg-white rounded-2xl border border-violet-100 animate-pulse" />
            }
          >
            <TaggedPlacesMap userLocation={userLocation} radius={20} />
          </Suspense>
        </motion.div>
      </div>

      <PlaceTagging
        isOpen={showTagModal}
        onClose={() => setShowTagModal(false)}
        userLocation={userLocation}
      />
    </div>
  );
}
