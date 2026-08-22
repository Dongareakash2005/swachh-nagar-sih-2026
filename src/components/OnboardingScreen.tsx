import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { MapPin, Languages, Loader, Check } from 'lucide-react';
import { translations, Language, languageOptions } from './translations';

interface District {
  name: string;
  coordinates: { lat: number; lng: number };
}

const maharashtraDistricts: District[] = [
  { name: 'Wadala, Mumbai', coordinates: { lat: 19.0178, lng: 72.8478 } },
  { name: 'Mumbai', coordinates: { lat: 19.0760, lng: 72.8777 } },
  { name: 'Thane', coordinates: { lat: 19.2183, lng: 72.9781 } },
  { name: 'Pune', coordinates: { lat: 18.5204, lng: 73.8567 } },
  { name: 'Nagpur', coordinates: { lat: 21.1458, lng: 79.0882 } },
  { name: 'Nashik', coordinates: { lat: 19.9975, lng: 73.7898 } }
];

interface OnboardingScreenProps {
  onComplete: (district: string, coordinates: { lat: number; lng: number }, language: Language, customLanguage?: string) => void;
  currentLanguage: Language;
  customLanguage?: string;
  onLanguageChange: (language: Language, customLanguage?: string) => void;
}

export function OnboardingScreen({ onComplete, currentLanguage, customLanguage, onLanguageChange }: OnboardingScreenProps) {
  const [step, setStep] = useState<'language' | 'location'>('language');
  const [locationStep, setLocationStep] = useState<'request' | 'detecting' | 'detected' | 'manual'>('request');
  const [detectedDistrict, setDetectedDistrict] = useState<District | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<string>('');
  const [customLangInput, setCustomLangInput] = useState<string>(customLanguage || '');
  const [isOthersSelected, setIsOthersSelected] = useState<boolean>(currentLanguage === 'others');

  const t = translations[currentLanguage] || translations.english;

  // Simulate GPS detection for Wadala, Mumbai
  const simulateGPSDetection = () => {
    setLocationStep('detecting');
    
    // Simulate GPS detection delay and detect Wadala, Mumbai
    setTimeout(() => {
      const wadala = maharashtraDistricts.find(d => d.name === 'Wadala, Mumbai') || maharashtraDistricts[0];
      setDetectedDistrict(wadala);
      setLocationStep('detected');
    }, 1200);
  };

  const handleLanguageSelect = (language: Language) => {
    if (language === 'others') {
      setIsOthersSelected(true);
      onLanguageChange('others', customLangInput.trim() || 'Others');
    } else {
      setIsOthersSelected(false);
      onLanguageChange(language, undefined);
    }
  };

  const handleProceedToLocation = () => {
    if (isOthersSelected || currentLanguage === 'others') {
      const chosen = customLangInput.trim() || 'Others';
      onLanguageChange('others', chosen);
    }
    setStep('location');
  };

  const handleUseDetectedLocation = () => {
    if (detectedDistrict) {
      onComplete(
        detectedDistrict.name, 
        detectedDistrict.coordinates, 
        currentLanguage,
        currentLanguage === 'others' ? (customLangInput.trim() || 'Others') : undefined
      );
    }
  };

  const handleManualDistrictSelect = () => {
    const district = maharashtraDistricts.find(d => d.name === selectedDistrict);
    if (district) {
      onComplete(
        district.name, 
        district.coordinates, 
        currentLanguage,
        currentLanguage === 'others' ? (customLangInput.trim() || 'Others') : undefined
      );
    }
  };

  if (step === 'language') {
    return (
      <div className="min-h-screen bg-[#FAFBF8] flex flex-col items-center justify-center p-6 text-[#17202A]">
        <div className="text-center mb-6">
          <div className="w-44 mx-auto mb-4 p-2 bg-[#EAF5E8] rounded-2xl border border-[#138808]/30 shadow-md">
            <img 
              src="/logo.svg" 
              alt="CleanCity Logo" 
              className="w-full h-auto object-contain"
            />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#000080]">CleanCity</h1>
          <p className="text-xs font-semibold text-[#52606D] mt-1">
            {translations.english.selectLanguage}
          </p>
        </div>

        <div className="w-full max-w-sm space-y-2.5">
          {languageOptions.map((option) => (
            <Button
              key={option.value}
              variant={
                (option.value === 'others' && isOthersSelected) ||
                (option.value !== 'others' && !isOthersSelected && currentLanguage === option.value)
                  ? "default" 
                  : "outline"
              }
              className={`w-full justify-between h-auto py-3 px-4 rounded-xl font-bold text-xs transition-all ${
                ((option.value === 'others' && isOthersSelected) ||
                (option.value !== 'others' && !isOthersSelected && currentLanguage === option.value))
                  ? 'bg-[#000080] text-white hover:bg-[#000066] shadow-xs'
                  : 'text-[#17202A] hover:bg-[#EAF5E8] bg-[#F4F9F2] border-[#138808]/25'
              }`}
              onClick={() => handleLanguageSelect(option.value)}
            >
              <span>{option.label}</span>
              {((option.value === 'others' && isOthersSelected) ||
                (option.value !== 'others' && !isOthersSelected && currentLanguage === option.value)) && (
                <Check className="w-4 h-4 text-[#FF9933]" />
              )}
            </Button>
          ))}

          {/* When user selects "Others", show language preference prompt */}
          {isOthersSelected && (
            <div className="mt-3 p-3.5 bg-[#FFF1E3] rounded-xl border border-[#FF9933]/40 shadow-xs space-y-2">
              <label className="block text-xs font-bold text-[#17202A]">
                Which language do you prefer?
              </label>
              <Input
                type="text"
                placeholder="Enter your language"
                value={customLangInput}
                onChange={(e) => {
                  setCustomLangInput(e.target.value);
                  onLanguageChange('others', e.target.value);
                }}
                className="w-full bg-[#FAFBF8] border-[#FF9933]/30 text-xs font-medium"
                autoFocus
              />
            </div>
          )}
        </div>

        <Button 
          className="mt-6 w-full max-w-sm bg-[#FF9933] hover:bg-[#e88825] text-[#17202A] font-bold shadow-md text-sm py-3 rounded-xl"
          onClick={handleProceedToLocation}
        >
          {translations[currentLanguage]?.continue || translations.english.continue}
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFBF8] flex flex-col items-center justify-center p-6 text-[#17202A]">
      <div className="text-center mb-6">
        <div className="w-44 mx-auto mb-4 p-2 bg-[#EAF5E8] rounded-2xl border border-[#138808]/30 shadow-md">
          <img 
            src="/logo.svg" 
            alt="CleanCity Logo" 
            className="w-full h-auto object-contain"
          />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[#000080]">CleanCity</h1>
        <p className="text-xs font-semibold text-[#52606D] mt-1">
          National Citizen Civic Reporting Portal
        </p>
      </div>

      {locationStep === 'request' && (
        <div className="w-full max-w-sm space-y-4">
          <div className="text-center mb-4 bg-[#F4F9F2] p-4 rounded-xl border border-[#138808]/25 shadow-2xs">
            <h2 className="text-base font-bold text-[#17202A] mb-1">{t.requestLocation}</h2>
            <p className="text-xs text-[#52606D] leading-relaxed">
              {t.allowLocation}
            </p>
          </div>
          
          <Button 
            className="w-full bg-[#FF9933] hover:bg-[#e88825] text-[#17202A] font-bold text-sm py-3 rounded-xl shadow-md"
            onClick={simulateGPSDetection}
          >
            <MapPin className="w-4 h-4 mr-2 text-[#000080]" />
            {t.requestLocation}
          </Button>
        </div>
      )}

      {locationStep === 'detecting' && (
        <div className="text-center p-6 bg-[#F4F9F2] rounded-xl border border-[#138808]/25 shadow-2xs w-full max-w-sm">
          <Loader className="w-8 h-8 animate-spin text-[#000080] mx-auto mb-3" />
          <p className="text-xs font-bold text-[#17202A]">{t.detectingLocation}</p>
          <p className="text-[11px] text-[#52606D] mt-1">Acquiring high-precision GPS coordinates...</p>
        </div>
      )}

      {locationStep === 'detected' && detectedDistrict && (
        <div className="w-full max-w-sm space-y-4">
          <div className="text-center mb-2">
            <div className="bg-[#EAF5E8] text-[#138808] border-2 border-green-300 px-4 py-3.5 rounded-xl shadow-xs">
              <p className="font-bold text-[11px] uppercase tracking-wider">{t.locationDetected}</p>
              <p className="text-base font-bold text-[#17202A] mt-1">{detectedDistrict.name}</p>
              <p className="text-xs text-[#52606D] font-mono mt-0.5">
                {detectedDistrict.coordinates.lat.toFixed(4)}, {detectedDistrict.coordinates.lng.toFixed(4)}
              </p>
            </div>
          </div>
          
          <Button 
            className="w-full bg-[#FF9933] hover:bg-[#e88825] text-[#17202A] font-bold text-sm py-3 rounded-xl shadow-md"
            onClick={handleUseDetectedLocation}
          >
            <MapPin className="w-4 h-4 mr-2 text-[#000080]" />
            {t.useThisLocation}
          </Button>
        </div>
      )}

      {/* Language toggle at bottom */}
      <div className="absolute bottom-4 left-4">
        <Select 
          value={currentLanguage} 
          onValueChange={(value: string) => {
            if (value === 'others') {
              setIsOthersSelected(true);
              setStep('language');
            } else {
              setIsOthersSelected(false);
              onLanguageChange(value as Language, undefined);
            }
          }}
        >
          <SelectTrigger className="w-auto bg-[#F4F9F2] border-[#138808]/30 text-xs font-bold text-[#17202A]">
            <Languages className="w-4 h-4 mr-2 text-[#000080]" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {languageOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}