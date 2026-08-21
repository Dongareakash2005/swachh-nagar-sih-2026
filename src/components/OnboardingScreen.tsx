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

const westBengalDistricts: District[] = [
  { name: 'Siliguri', coordinates: { lat: 26.7271, lng: 88.3953 } },
  { name: 'Darjeeling', coordinates: { lat: 27.0360, lng: 88.2627 } },
  { name: 'Jalpaiguri', coordinates: { lat: 26.5499, lng: 88.7177 } },
  { name: 'Cooch Behar', coordinates: { lat: 26.3157, lng: 89.4591 } },
  { name: 'Alipurduar', coordinates: { lat: 26.4915, lng: 89.5229 } },
  { name: 'Kalimpong', coordinates: { lat: 27.0587, lng: 88.4669 } }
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

  // Simulate GPS detection for Siliguri
  const simulateGPSDetection = () => {
    setLocationStep('detecting');
    
    // Simulate GPS detection delay and detect Siliguri
    setTimeout(() => {
      const siliguri = westBengalDistricts.find(d => d.name === 'Siliguri')!;
      setDetectedDistrict(siliguri);
      setLocationStep('detected');
    }, 1500);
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
    const district = westBengalDistricts.find(d => d.name === selectedDistrict);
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
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-teal-50 flex flex-col items-center justify-center p-6">
        <div className="text-center mb-8">
          <div className="relative w-20 h-20 mx-auto mb-4">
            {/* Tricolor border */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-orange-500 via-white to-green-600 p-1">
              <div className="w-full h-full bg-white rounded-full flex items-center justify-center">
                <img 
                  src="/logo.png" 
                  alt="Swachh Nagar Logo" 
                  className="w-14 h-14 object-contain rounded-full"
                />
              </div>
            </div>
          </div>
          <h1 className="text-2xl mb-2 text-primary">Swachh Nagar</h1>
          <p className="text-muted-foreground">
            {translations.english.selectLanguage}
          </p>
        </div>

        <div className="w-full max-w-sm space-y-3">
          {languageOptions.map((option) => (
            <Button
              key={option.value}
              variant={
                (option.value === 'others' && isOthersSelected) ||
                (option.value !== 'others' && !isOthersSelected && currentLanguage === option.value)
                  ? "default" 
                  : "outline"
              }
              className="w-full justify-between h-auto py-3 px-4"
              onClick={() => handleLanguageSelect(option.value)}
            >
              <span>{option.label}</span>
              {((option.value === 'others' && isOthersSelected) ||
                (option.value !== 'others' && !isOthersSelected && currentLanguage === option.value)) && (
                <Check className="w-4 h-4" />
              )}
            </Button>
          ))}

          {/* When user selects "Others", show language preference prompt */}
          {isOthersSelected && (
            <div className="mt-4 p-4 bg-white rounded-lg border border-teal-200 shadow-sm space-y-3">
              <label className="block text-sm font-medium text-gray-800">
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
                className="w-full bg-background"
                autoFocus
              />
            </div>
          )}
        </div>

        <Button 
          className="mt-8 w-full max-w-sm"
          onClick={handleProceedToLocation}
        >
          {translations[currentLanguage]?.continue || translations.english.continue}
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-teal-50 flex flex-col items-center justify-center p-6">
      <div className="text-center mb-8">
        <div className="relative w-20 h-20 mx-auto mb-4">
          {/* Tricolor border */}
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-orange-500 via-white to-green-600 p-1">
            <div className="w-full h-full bg-white rounded-full flex items-center justify-center">
              <img 
                src="/logo.png" 
                alt="Swachh Nagar Logo" 
                className="w-14 h-14 object-contain rounded-full"
              />
            </div>
          </div>
        </div>
        <h1 className="text-2xl mb-2 text-primary">Swachh Nagar</h1>
        <p className="text-sm text-muted-foreground">
          Digital Civic Reporting Platform
        </p>
      </div>

      {locationStep === 'request' && (
        <div className="w-full max-w-sm space-y-4">
          <div className="text-center mb-6">
            <h2 className="text-xl mb-2">{t.requestLocation}</h2>
            <p className="text-sm text-muted-foreground">
              {t.allowLocation}
            </p>
          </div>
          
          <Button 
            className="w-full"
            onClick={simulateGPSDetection}
          >
            <MapPin className="w-4 h-4 mr-2" />
            {t.requestLocation}
          </Button>
        </div>
      )}

      {locationStep === 'detecting' && (
        <div className="text-center">
          <Loader className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
          <p>{t.detectingLocation}</p>
        </div>
      )}

      {locationStep === 'detected' && detectedDistrict && (
        <div className="w-full max-w-sm space-y-4">
          <div className="text-center mb-6">
            <div className="bg-green-100 text-green-800 px-4 py-3 rounded-lg mb-4">
              <p className="font-medium">{t.locationDetected}</p>
              <p className="text-lg">{detectedDistrict.name}</p>
              <p className="text-sm opacity-75">
                {detectedDistrict.coordinates.lat.toFixed(4)}, {detectedDistrict.coordinates.lng.toFixed(4)}
              </p>
            </div>
          </div>

          <p className='text-red-500'>For this prototype, we have used a simulated location detection process. In a real-world application, we would implement actual GPS location detection.</p>
          
          <Button 
            className="w-full"
            onClick={handleUseDetectedLocation}
          >
            <MapPin className="w-4 h-4 mr-2" />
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
          <SelectTrigger className="w-auto">
            <Languages className="w-4 h-4 mr-2" />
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