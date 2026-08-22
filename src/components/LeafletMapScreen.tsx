import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ArrowUp, Eye, X } from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { motion } from 'motion/react';
import { Report, User } from '../App';
import { translations } from './translations';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { getDistrictCenter, generateRandomCoordinates } from '../utils/mapConfig';

// Fix for default markers in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface LeafletMapScreenProps {
  reports: Report[];
  user: User;
  onReportSelect: (report: Report) => void;
  onUpvote: (reportId: string) => void;
}

type FilterType = 'all' | 'road' | 'garbage' | 'water' | 'streetlight' | 'unresolved';

export function LeafletMapScreen({ reports, user, onReportSelect, onUpvote }: LeafletMapScreenProps) {
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('all');
  const [selectedPin, setSelectedPin] = useState<Report | null>(null);
  const [reportCoordinates, setReportCoordinates] = useState<Map<string, [number, number]>>(new Map());
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);

  const t = translations[user.language];

  const filterOptions: { value: FilterType; label: string; color: string }[] = [
    { value: 'all', label: t.allReports, color: 'bg-[#000080]' },
    { value: 'road', label: t.road, color: 'bg-[#D32F2F]' },
    { value: 'garbage', label: t.garbage, color: 'bg-[#FF9933]' },
    { value: 'water', label: t.water, color: 'bg-[#000080]' },
    { value: 'streetlight', label: t.streetlight, color: 'bg-[#FF9933]' },
    { value: 'unresolved', label: t.unresolved, color: 'bg-[#D32F2F]' }
  ];

  const getStatusColor = (status: Report['status']) => {
    switch (status) {
      case 'pending': return '#D32F2F';
      case 'acknowledged': return '#000080';
      case 'submitted': return '#FF9933';
      case 'resolved': return '#138808';
      default: return '#52606D';
    }
  };

  const getStatusText = (status: Report['status']) => {
    switch (status) {
      case 'pending': return t.statusPending;
      case 'submitted': return t.statusInProgress;
      case 'resolved': return t.statusResolved;
      default: return status;
    }
  };

  const filteredReports = reports
    .filter(report => report.district === user.district)
    .filter(report => {
      if (selectedFilter === 'all') return true;
      if (selectedFilter === 'unresolved') return report.status !== 'resolved';
      return report.type.toLowerCase() === selectedFilter;
    });

  const formatTimeAgo = (timestamp: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - timestamp.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 60) {
      return `${diffMins} ${t.minutesAgo}`;
    } else if (diffHours < 24) {
      return `${diffHours} ${t.hoursAgo}`;
    } else {
      return `${diffDays} ${t.daysAgo}`;
    }
  };

  // Generate stable coordinates for reports (only when reports change, not on filter)
  useEffect(() => {
    const districtCenter = getDistrictCenter(user.district);
    const newCoordinates = new Map<string, [number, number]>();
    
    // Generate coordinates for all reports in the district
    const districtReports = reports.filter(report => report.district === user.district);
    const coordinates = generateRandomCoordinates(districtCenter, districtReports.length, 5);
    
    districtReports.forEach((report, index) => {
      if (!reportCoordinates.has(report.id)) {
        newCoordinates.set(report.id, coordinates[index] || districtCenter);
      } else {
        newCoordinates.set(report.id, reportCoordinates.get(report.id)!);
      }
    });
    
    setReportCoordinates(newCoordinates);
  }, [reports, user.district]);

  // Initialize map
  useEffect(() => {
    if (!mapRef.current) return;

    // Get district center coordinates
    const districtCenter = getDistrictCenter(user.district);
    
    // Initialize map with proper options
    leafletMapRef.current = L.map(mapRef.current, {
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: true,
      doubleClickZoom: true,
      boxZoom: true,
      keyboard: true,
      dragging: true,
      touchZoom: true
    }).setView([districtCenter[1], districtCenter[0]], 12);

    // Ensure zoom control is positioned correctly
    leafletMapRef.current.zoomControl.setPosition('topright');

    // Add tile layer (OpenStreetMap)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors | Fallback Map'
    }).addTo(leafletMapRef.current);

    // Cleanup function
    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, [user.district]);

  // Update markers when reports change
  useEffect(() => {
    if (!leafletMapRef.current || reportCoordinates.size === 0) return;

    // Clear existing markers
    markersRef.current.forEach(marker => {
      leafletMapRef.current?.removeLayer(marker);
    });
    markersRef.current = [];

    // Add new markers for filtered reports
    filteredReports.forEach((report) => {
      const coordinates = reportCoordinates.get(report.id);
      if (!coordinates) return;
      
      // Create custom icon based on status
      const customIcon = L.divIcon({
        className: 'custom-leaflet-marker',
        html: `
          <div style="
            background-color: ${getStatusColor(report.status)};
            width: 32px;
            height: 32px;
            border-radius: 50%;
            border: 3px solid white;
            box-shadow: 0 3px 10px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 16px;
            font-weight: bold;
            cursor: pointer;
            transition: transform 0.2s ease;
            position: relative;
          ">
            📍
            ${report.priority === 'high' ? `
              <div style="
                position: absolute;
                top: -3px;
                right: -3px;
                width: 12px;
                height: 12px;
                background: #dc2626;
                border-radius: 50%;
                border: 2px solid white;
                animation: pulse 2s infinite;
              "></div>
            ` : ''}
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 32]
      });

      const marker = L.marker([coordinates[1], coordinates[0]], { icon: customIcon })
        .addTo(leafletMapRef.current!);

      // Add popup
      const popupContent = `
        <div style="min-width: 250px; max-width: 300px;">
          <div style="display: flex; align-items: center; justify-between; margin-bottom: 8px;">
            <h3 style="margin: 0; font-size: 16px; font-weight: bold; color: #1f2937;">${report.title}</h3>
            <span style="font-size: 12px; color: #6b7280;">${formatTimeAgo(report.timestamp)}</span>
          </div>
          
          <p style="margin: 8px 0; font-size: 13px; color: #4b5563;">${report.ward} • ${report.street}</p>
          <p style="margin: 8px 0; font-size: 14px; color: #1f2937; line-height: 1.4;">${report.description}</p>
          
          <div style="margin: 12px 0; display: flex; align-items: center; gap: 8px;">
            <span style="
              background: ${getStatusColor(report.status)};
              color: white;
              padding: 4px 8px;
              border-radius: 12px;
              font-size: 11px;
              font-weight: 600;
            ">
              ${getStatusText(report.status)}
            </span>
            <span style="
              background: #f3f4f6;
              color: #374151;
              padding: 4px 8px;
              border-radius: 8px;
              font-size: 11px;
            ">
              ${report.aiTag} - ${report.aiConfidence}%
            </span>
          </div>
          
          <button 
            onclick="window.selectReportFromMap('${report.id}')" 
            style="
              background: #3b82f6;
              color: white;
              border: none;
              padding: 8px 16px;
              border-radius: 6px;
              cursor: pointer;
              font-size: 12px;
              font-weight: 500;
              margin-top: 8px;
              transition: background-color 0.2s ease;
            "
            onmouseover="this.style.backgroundColor='#2563eb'"
            onmouseout="this.style.backgroundColor='#3b82f6'"
          >
            View Details
          </button>
        </div>
      `;

      marker.bindPopup(popupContent, {
        maxWidth: 300,
        className: 'custom-popup'
      });
      
      // Add click handler for both marker and popup
      marker.on('click', (e) => {
        e.originalEvent?.stopPropagation();
        setSelectedPin(report);
      });

      // Also handle popup close to close our sheet
      marker.on('popupclose', () => {
        // Small delay to allow popup button clicks to work
        setTimeout(() => {
          if (selectedPin?.id === report.id) {
            setSelectedPin(null);
          }
        }, 100);
      });

      markersRef.current.push(marker);
    });

    // Global function for popup button clicks
    (window as any).selectReportFromMap = (reportId: string) => {
      const report = filteredReports.find(r => r.id === reportId);
      if (report) {
        setSelectedPin(report);
        // Close any open popups
        leafletMapRef.current?.closePopup();
      }
    };

  }, [filteredReports, reportCoordinates, selectedPin, t]);

  return (
    <div className="flex flex-col bg-[#F4F9F2] relative" style={{ height: 'calc(100vh - 5rem)' }}>
      {/* Header */}
      <div className="bg-[#000080] text-white border-b-4 border-[#138808] sticky top-0 z-50 flex-shrink-0 shadow-md">
        <div className="max-w-6xl mx-auto p-4 sm:px-6 w-full">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">{t.map}</h1>
              <p className="text-xs text-[#EAF5E8]">Live Geo-Spatial Incident Heatmap & Triage Pins</p>
            </div>
            <Badge variant="secondary" className="text-xs font-bold text-[#000080] bg-[#EAF0FA] border border-[#000080]/30">
              🍃 OpenStreetMap
            </Badge>
          </div>
          
          {/* Filter Chips */}
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {filterOptions.map((option) => {
              const isSelected = selectedFilter === option.value;
              return (
                <Button
                  key={option.value}
                  variant={isSelected ? "default" : "outline"}
                  size="sm"
                  className={`whitespace-nowrap font-bold text-xs h-8 px-3 rounded-full transition-all ${
                    isSelected 
                      ? 'bg-[#138808] hover:bg-[#0B6B06] text-white border-0 shadow-xs' 
                      : 'bg-white/10 text-white hover:bg-white/20 border-white/20'
                  }`}
                  onClick={() => setSelectedFilter(option.value)}
                >
                  <div className={`w-2 h-2 rounded-full ${option.color} mr-1.5`}></div>
                  {option.label}
                </Button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Map Container - takes remaining space above bottom nav */}
      <div className="relative flex-1 z-10">
        <div 
          ref={mapRef} 
          className="w-full h-full relative z-10"
          style={{ minHeight: '400px' }}
        />

        {/* District Info */}
        <div className="absolute top-4 left-4 bg-[#EAF5E8]/95 backdrop-blur-xs px-3.5 py-2 rounded-xl text-xs font-bold text-[#17202A] shadow-md border border-[#138808]/30 z-20 flex items-center gap-1.5">
          <span className="text-[#138808]">📍</span>
          <span className="text-[#000080]">{user.district}</span>
          <span className="text-[#52606D]">•</span>
          <span className="text-[#0B6B06]">{filteredReports.length} reports</span>
        </div>
      </div>

      {/* Custom Bottom Popup for Selected Pin */}
      {selectedPin && (
        <motion.div 
          className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto bg-[#FAFBF8] border-t-4 border-[#138808] rounded-t-2xl shadow-2xl z-[10000] text-[#17202A]"
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", damping: 25, stiffness: 500 }}
        >
          <div className="max-h-[65vh] overflow-y-auto">
            {/* Header with close button */}
            <div className="flex items-center justify-between p-4 border-b border-[#138808]/20 bg-[#000080] text-white sticky top-0">
              <h3 className="text-sm font-bold text-white text-left truncate pr-2">{selectedPin.title}</h3>
              <button
                onClick={() => setSelectedPin(null)}
                className="p-1 hover:bg-white/20 rounded-lg transition-colors text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-4 space-y-3.5">
              <div className="aspect-video relative rounded-xl overflow-hidden border border-[#138808]/30 bg-slate-900">
                <ImageWithFallback
                  src={selectedPin.imageUrl}
                  alt={selectedPin.title}
                  className="w-full h-full object-cover"
                />
                {selectedPin.isTamperDetected && (
                  <div className="absolute top-2 right-2 bg-[#D32F2F] text-white text-xs font-bold px-2 py-1 rounded">
                    {t.tamperDetected}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge className={`text-xs font-bold ${
                    selectedPin.status === 'pending' ? 'bg-red-100 text-[#D92D20] border-red-300' :
                    selectedPin.status === 'submitted' ? 'bg-[#FFF1E3] text-[#D97706] border-amber-300' :
                    'bg-[#EAF5E8] text-[#138808] border-green-300'
                  }`}>
                    {getStatusText(selectedPin.status)}
                  </Badge>
                  <span className="text-xs font-medium text-[#52606D]">
                    {formatTimeAgo(selectedPin.timestamp)}
                  </span>
                </div>

                <p className="text-xs font-semibold text-[#52606D]">
                  {selectedPin.ward} • {selectedPin.street} • {selectedPin.distance}km away
                </p>

                <Badge variant="secondary" className="text-xs font-medium bg-[#EAF0FA] text-[#000080] border border-[#000080]/25">
                  {selectedPin.aiTag} — {selectedPin.aiConfidence}% {t.confidence}
                </Badge>

                <p className="text-xs text-[#17202A] leading-relaxed bg-[#F4F9F2] p-3 rounded-lg border border-[#138808]/20">
                  {selectedPin.description}
                </p>
              </div>

              <div className="flex gap-2 pt-1">
                <Button
                  variant="outline"
                  className="flex-1 bg-[#EAF5E8] hover:bg-[#DFF0DC] border-[#138808]/30 text-[#000080] font-bold text-xs h-9"
                  onClick={() => onReportSelect(selectedPin)}
                >
                  <Eye className="w-4 h-4 mr-1.5 text-[#138808]" />
                  {t.viewDetails}
                </Button>
                
                <motion.button
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold ${
                    selectedPin.hasUserUpvoted
                      ? 'bg-[#138808] text-white shadow-xs'
                      : 'bg-[#FFF1E3] text-[#D97706] border border-[#FF9933]/30 hover:bg-[#ffe5cb]'
                  }`}
                  onClick={() => onUpvote(selectedPin.id)}
                  whileTap={{ scale: 1.05 }}
                >
                  <ArrowUp className="w-4 h-4" />
                  {selectedPin.upvotes}
                </motion.button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}