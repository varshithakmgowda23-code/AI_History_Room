import React from 'react';

export function CharacterAvatar({ avatarId, isSpeaking = false, size = "large", className = "" }) {
  const isLarge = size === "large";
  const isSmall = size === "small";

  const width = isSmall ? 80 : isLarge ? 240 : 150;
  const height = isSmall ? 80 : isLarge ? 260 : 160;

  // Render character specific details
  const renderAvatarDetails = () => {
    switch (avatarId) {
      case "gandhi":
        return (
          <g>
            {/* Shoulders / Shawl */}
            <path d="M 30 210 Q 120 185 210 210 L 220 260 L 20 260 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
            <path d="M 60 210 Q 120 240 180 210" fill="none" stroke="#e2e8f0" strokeWidth="3" />
            {/* Neck */}
            <rect x="100" y="150" width="40" height="40" fill="#d49b6a" rx="4" />
            {/* Head (Bald) */}
            <ellipse cx="120" cy="115" rx="46" ry="54" fill="#d49b6a" />
            {/* Ears */}
            <ellipse cx="70" cy="120" rx="9" ry="16" fill="#c58a5b" />
            <ellipse cx="170" cy="120" rx="9" ry="16" fill="#c58a5b" />
            {/* Spectacles (Iconic Round Wire Glasses) */}
            <circle cx="102" cy="110" r="14" fill="none" stroke="#475569" strokeWidth="2.5" />
            <circle cx="138" cy="110" r="14" fill="none" stroke="#475569" strokeWidth="2.5" />
            <line x1="116" y1="110" x2="124" y2="110" stroke="#475569" strokeWidth="2.5" />
            <line x1="72" y1="110" x2="88" y2="110" stroke="#475569" strokeWidth="2" />
            <line x1="152" y1="110" x2="168" y2="110" stroke="#475569" strokeWidth="2" />
            {/* Eyes */}
            <ellipse className="avatar-eye" cx="102" cy="110" rx="3" ry="4" fill="#1e293b" />
            <ellipse className="avatar-eye" cx="138" cy="110" rx="3" ry="4" fill="#1e293b" />
            {/* Eyebrows */}
            <path d="M 92 98 Q 102 94 112 98" fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 128 98 Q 138 94 148 98" fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
            {/* Nose */}
            <path d="M 120 110 L 118 126 L 124 126" fill="none" stroke="#a16207" strokeWidth="2" strokeLinecap="round" />
            {/* Mustache */}
            <path d="M 106 135 Q 120 133 134 135 Q 120 140 106 135" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1" />
            {/* Mouth */}
            <ellipse className={`avatar-mouth ${isSpeaking ? "mouth-speaking" : ""}`} cx="120" cy="144" rx={isSpeaking ? "8" : "6"} ry={isSpeaking ? "6" : "2"} fill="#7f1d1d" />
          </g>
        );

      case "nehru":
        return (
          <g>
            {/* Sherwani / Coat */}
            <path d="M 30 210 Q 120 180 210 210 L 220 260 L 20 260 Z" fill="#1e293b" stroke="#334155" strokeWidth="2" />
            {/* Nehru Collar */}
            <rect x="94" y="172" width="52" height="20" fill="#0f172a" stroke="#475569" strokeWidth="1.5" rx="3" />
            {/* Red Rose on lapel */}
            <circle cx="82" cy="215" r="7" fill="#dc2626" />
            <path d="M 82 222 Q 80 230 84 235" stroke="#16a34a" strokeWidth="2" fill="none" />
            {/* Head */}
            <ellipse cx="120" cy="118" rx="44" ry="52" fill="#e2a77a" />
            {/* Ears */}
            <ellipse cx="73" cy="120" rx="8" ry="14" fill="#c98a58" />
            <ellipse cx="167" cy="120" rx="8" ry="14" fill="#c98a58" />
            {/* Gandhi Cap (White) */}
            <path d="M 72 95 Q 120 60 168 95 L 164 78 Q 120 50 76 78 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
            {/* Eyes */}
            <ellipse className="avatar-eye" cx="104" cy="115" rx="4" ry="4" fill="#1e293b" />
            <ellipse className="avatar-eye" cx="136" cy="115" rx="4" ry="4" fill="#1e293b" />
            {/* Eyebrows */}
            <path d="M 94 105 Q 104 102 114 105" fill="none" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 126 105 Q 136 102 146 105" fill="none" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
            {/* Nose */}
            <path d="M 120 114 L 118 130 L 123 130" fill="none" stroke="#9a3412" strokeWidth="2" strokeLinecap="round" />
            {/* Mouth */}
            <ellipse className={`avatar-mouth ${isSpeaking ? "mouth-speaking" : ""}`} cx="120" cy="144" rx={isSpeaking ? "8" : "6"} ry={isSpeaking ? "5" : "2"} fill="#7f1d1d" />
          </g>
        );

      case "bose":
        return (
          <g>
            {/* INA Military Uniform */}
            <path d="M 25 205 Q 120 175 215 205 L 225 260 L 15 260 Z" fill="#4d5320" stroke="#393e15" strokeWidth="2" />
            {/* Epaulets with star */}
            <rect x="30" y="200" width="28" height="12" fill="#ca8a04" rx="2" />
            <rect x="182" y="200" width="28" height="12" fill="#ca8a04" rx="2" />
            {/* High military collar */}
            <path d="M 96 172 L 144 172 L 140 190 L 100 190 Z" fill="#393e15" />
            {/* Head */}
            <ellipse cx="120" cy="118" rx="44" ry="50" fill="#dfa275" />
            {/* Ears */}
            <ellipse cx="73" cy="120" rx="8" ry="14" fill="#c48554" />
            <ellipse cx="167" cy="120" rx="8" ry="14" fill="#c48554" />
            {/* Military Field Cap */}
            <path d="M 68 96 Q 120 70 172 96 L 168 76 Q 120 58 72 76 Z" fill="#4d5320" stroke="#2e320f" strokeWidth="2" />
            <circle cx="120" cy="80" r="6" fill="#eab308" />
            {/* Round Glasses */}
            <circle cx="104" cy="114" r="12" fill="none" stroke="#e2e8f0" strokeWidth="2" />
            <circle cx="136" cy="114" r="12" fill="none" stroke="#e2e8f0" strokeWidth="2" />
            <line x1="116" y1="114" x2="124" y2="114" stroke="#e2e8f0" strokeWidth="2" />
            {/* Eyes */}
            <ellipse className="avatar-eye" cx="104" cy="114" rx="3.5" ry="3.5" fill="#1e293b" />
            <ellipse className="avatar-eye" cx="136" cy="114" rx="3.5" ry="3.5" fill="#1e293b" />
            {/* Determined eyebrows */}
            <path d="M 92 102 L 114 106" stroke="#1f2937" strokeWidth="3" strokeLinecap="round" />
            <path d="M 148 102 L 126 106" stroke="#1f2937" strokeWidth="3" strokeLinecap="round" />
            {/* Nose */}
            <path d="M 120 114 L 118 129 L 124 129" fill="none" stroke="#854d0e" strokeWidth="2" strokeLinecap="round" />
            {/* Firm resolute mouth */}
            <ellipse className={`avatar-mouth ${isSpeaking ? "mouth-speaking" : ""}`} cx="120" cy="144" rx={isSpeaking ? "8" : "7"} ry={isSpeaking ? "6" : "2"} fill="#7f1d1d" />
          </g>
        );

      case "churchill":
        return (
          <g>
            {/* Pinstripe Suit & Dark Coat */}
            <path d="M 20 205 Q 120 175 220 205 L 230 260 L 10 260 Z" fill="#0f172a" stroke="#1e293b" strokeWidth="2" />
            {/* White collar & Bowtie */}
            <polygon points="105,180 135,180 120,200" fill="#f8fafc" />
            <polygon points="108,196 132,196 120,204" fill="#0284c7" />
            {/* Broad head & Jowls */}
            <ellipse cx="120" cy="122" rx="49" ry="54" fill="#fbcfe8" />
            {/* Receding Hair */}
            <path d="M 68 115 Q 64 80 85 70 Q 120 85 155 70 Q 176 80 172 115" fill="none" stroke="#cbd5e1" strokeWidth="5" />
            {/* Ears */}
            <ellipse cx="69" cy="126" rx="9" ry="16" fill="#f472b6" opacity="0.5" />
            <ellipse cx="171" cy="126" rx="9" ry="16" fill="#f472b6" opacity="0.5" />
            {/* Eyes */}
            <ellipse className="avatar-eye" cx="102" cy="114" rx="4" ry="3.5" fill="#0f172a" />
            <ellipse className="avatar-eye" cx="138" cy="114" rx="4" ry="3.5" fill="#0f172a" />
            {/* Heavy Eyebrows */}
            <path d="M 90 104 Q 104 100 114 106" fill="none" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
            <path d="M 150 104 Q 136 100 126 106" fill="none" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
            {/* Prominent nose */}
            <path d="M 120 110 Q 116 128 120 132 Q 124 132 126 129" fill="none" stroke="#db2777" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
            {/* Mouth / Cigar */}
            <ellipse className={`avatar-mouth ${isSpeaking ? "mouth-speaking" : ""}`} cx="120" cy="148" rx={isSpeaking ? "9" : "6"} ry={isSpeaking ? "6" : "2"} fill="#881337" />
            {/* Cigar in corner of mouth */}
            <rect x="128" y="146" width="22" height="5" fill="#78350f" rx="2" transform="rotate(-15 128 146)" />
            <circle cx="150" cy="140" r="2.5" fill="#ef4444" />
          </g>
        );

      case "roosevelt":
        return (
          <g>
            {/* Dark 1940s Presidential Suit */}
            <path d="M 25 205 Q 120 175 215 205 L 225 260 L 15 260 Z" fill="#1e293b" />
            {/* Shirt & Blue Tie */}
            <polygon points="105,178 135,178 120,205" fill="#f8fafc" />
            <polygon points="116,192 124,192 126,230 114,230" fill="#2563eb" />
            {/* Head */}
            <ellipse cx="120" cy="120" rx="45" ry="52" fill="#fed7aa" />
            {/* Greyish Hair parted back */}
            <path d="M 72 105 Q 70 70 120 64 Q 170 70 168 105" fill="#94a3b8" />
            {/* Pince-nez Glasses */}
            <circle cx="104" cy="114" r="13" fill="none" stroke="#b45309" strokeWidth="2" />
            <circle cx="136" cy="114" r="13" fill="none" stroke="#b45309" strokeWidth="2" />
            <line x1="117" y1="114" x2="123" y2="114" stroke="#b45309" strokeWidth="2" />
            {/* Eyes */}
            <ellipse className="avatar-eye" cx="104" cy="114" rx="3.5" ry="3.5" fill="#1e293b" />
            <ellipse className="avatar-eye" cx="136" cy="114" rx="3.5" ry="3.5" fill="#1e293b" />
            {/* Warm, dignified eyebrows */}
            <path d="M 94 104 Q 104 100 114 104" fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 126 104 Q 136 100 146 104" fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
            {/* Nose */}
            <path d="M 120 112 L 118 128 L 123 128" fill="none" stroke="#c2410c" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
            {/* Confident Smile */}
            <ellipse className={`avatar-mouth ${isSpeaking ? "mouth-speaking" : ""}`} cx="120" cy="144" rx={isSpeaking ? "8" : "7"} ry={isSpeaking ? "6" : "2.5"} fill="#881337" />
          </g>
        );

      case "turing":
        return (
          <g>
            {/* Tweed Jacket */}
            <path d="M 25 205 Q 120 178 215 205 L 225 260 L 15 260 Z" fill="#57534e" stroke="#44403c" strokeWidth="2" />
            {/* Knitted Sweater Vest & Tie */}
            <polygon points="105,178 135,178 120,205" fill="#f5f5f4" />
            <polygon points="117,190 123,190 125,230 115,230" fill="#b91c1c" />
            {/* Head */}
            <ellipse cx="120" cy="120" rx="43" ry="50" fill="#fde68a" opacity="0.9" />
            {/* Side-parted dark tousled hair */}
            <path d="M 72 108 C 65 70, 110 60, 130 62 C 160 60, 175 75, 168 112 C 158 90, 140 80, 120 80 C 100 80, 85 92, 72 108 Z" fill="#292524" />
            {/* Thoughtful Eyes */}
            <ellipse className="avatar-eye" cx="104" cy="116" rx="4" ry="4" fill="#1e293b" />
            <ellipse className="avatar-eye" cx="136" cy="116" rx="4" ry="4" fill="#1e293b" />
            {/* Eyebrows */}
            <path d="M 94 106 Q 104 102 114 106" fill="none" stroke="#292524" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 126 106 Q 136 102 146 106" fill="none" stroke="#292524" strokeWidth="2.5" strokeLinecap="round" />
            {/* Nose */}
            <path d="M 120 114 L 118 128 L 123 128" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
            {/* Mouth */}
            <ellipse className={`avatar-mouth ${isSpeaking ? "mouth-speaking" : ""}`} cx="120" cy="144" rx={isSpeaking ? "8" : "6"} ry={isSpeaking ? "6" : "2"} fill="#7f1d1d" />
          </g>
        );

      case "robespierre":
        return (
          <g>
            {/* French Revolutionary High-Collar Coat */}
            <path d="M 25 205 Q 120 175 215 205 L 225 260 L 15 260 Z" fill="#1e3a8a" stroke="#172554" strokeWidth="2" />
            {/* Ruffled White Cravat */}
            <path d="M 100 175 Q 120 185 140 175 L 135 220 Q 120 230 105 220 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
            {/* Pale Head */}
            <ellipse cx="120" cy="120" rx="42" ry="50" fill="#fef08a" opacity="0.8" />
            {/* 18th-century Powdered Wig with rolls */}
            <path d="M 70 115 C 60 70, 95 55, 120 55 C 145 55, 180 70, 170 115 C 165 95, 145 80, 120 80 C 95 80, 75 95, 70 115 Z" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1" />
            <circle cx="68" cy="100" r="10" fill="#e2e8f0" />
            <circle cx="172" cy="100" r="10" fill="#e2e8f0" />
            {/* Intense, piercing eyes */}
            <ellipse className="avatar-eye" cx="104" cy="116" rx="4" ry="4" fill="#1e293b" />
            <ellipse className="avatar-eye" cx="136" cy="116" rx="4" ry="4" fill="#1e293b" />
            {/* Arched strict eyebrows */}
            <path d="M 92 104 Q 104 100 114 104" fill="none" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 126 104 Q 136 100 148 104" fill="none" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
            {/* Straight nose */}
            <path d="M 120 112 L 118 128 L 123 128" fill="none" stroke="#ca8a04" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
            {/* Stern impassioned mouth */}
            <ellipse className={`avatar-mouth ${isSpeaking ? "mouth-speaking" : ""}`} cx="120" cy="144" rx={isSpeaking ? "8" : "6"} ry={isSpeaking ? "5" : "1.8"} fill="#881337" />
          </g>
        );

      case "marie_antoinette":
        return (
          <g>
            {/* Opulent Rococo Gown with Ruffles */}
            <path d="M 20 205 Q 120 175 220 205 L 230 260 L 10 260 Z" fill="#831843" stroke="#9d174d" strokeWidth="2" />
            <path d="M 80 185 Q 120 215 160 185" fill="#fdf2f8" stroke="#f472b6" strokeWidth="2" />
            {/* Pearl Necklace */}
            <circle cx="106" cy="172" r="3" fill="#f8fafc" />
            <circle cx="113" cy="175" r="3" fill="#f8fafc" />
            <circle cx="120" cy="176" r="3.5" fill="#f8fafc" />
            <circle cx="127" cy="175" r="3" fill="#f8fafc" />
            <circle cx="134" cy="172" r="3" fill="#f8fafc" />
            {/* Delicate Head */}
            <ellipse cx="120" cy="125" rx="40" ry="46" fill="#fef2f2" />
            {/* Huge Rococo Pouf Hair with Feathers & Ribbons */}
            <path d="M 72 120 C 50 80, 80 30, 120 30 C 160 30, 190 80, 168 120 C 160 95, 140 85, 120 85 C 100 85, 80 95, 72 120 Z" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1.5" />
            <circle cx="120" cy="40" r="10" fill="#38bdf8" />
            {/* Elegant Eyes with Lashes */}
            <ellipse className="avatar-eye" cx="105" cy="120" rx="4" ry="4" fill="#0284c7" />
            <ellipse className="avatar-eye" cx="135" cy="120" rx="4" ry="4" fill="#0284c7" />
            <path d="M 98 116 L 93 113" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M 142 116 L 147 113" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" />
            {/* Delicate Eyebrows */}
            <path d="M 96 112 Q 106 108 114 112" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
            <path d="M 126 112 Q 134 108 144 112" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
            {/* Petite nose */}
            <path d="M 120 120 L 118 131 L 122 131" fill="none" stroke="#f43f5e" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
            {/* Rosebud Lips */}
            <ellipse className={`avatar-mouth ${isSpeaking ? "mouth-speaking" : ""}`} cx="120" cy="146" rx={isSpeaking ? "7" : "5"} ry={isSpeaking ? "6" : "2.5"} fill="#e11d48" />
          </g>
        );

      case "lafayette":
        return (
          <g>
            {/* Continental / French Uniform */}
            <path d="M 25 205 Q 120 175 215 205 L 225 260 L 15 260 Z" fill="#1e3a8a" stroke="#1d4ed8" strokeWidth="2" />
            {/* Gold Epaulets */}
            <rect x="26" y="200" width="30" height="12" fill="#eab308" rx="2" />
            <rect x="184" y="200" width="30" height="12" fill="#eab308" rx="2" />
            {/* White Lapels & Gold Buttons */}
            <polygon points="90,175 120,175 110,230 85,230" fill="#f8fafc" />
            <polygon points="150,175 120,175 130,230 155,230" fill="#f8fafc" />
            <circle cx="102" cy="195" r="3" fill="#eab308" />
            <circle cx="138" cy="195" r="3" fill="#eab308" />
            {/* Head */}
            <ellipse cx="120" cy="122" rx="43" ry="50" fill="#fed7aa" />
            {/* Powdered Hair tied with ribbon */}
            <path d="M 72 110 Q 75 75 120 70 Q 165 75 168 110" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="3" />
            {/* Eyes */}
            <ellipse className="avatar-eye" cx="104" cy="116" rx="4" ry="4" fill="#1e293b" />
            <ellipse className="avatar-eye" cx="136" cy="116" rx="4" ry="4" fill="#1e293b" />
            {/* Noble Eyebrows */}
            <path d="M 94 106 Q 104 102 114 106" fill="none" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 126 106 Q 136 102 146 106" fill="none" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
            {/* Nose */}
            <path d="M 120 114 L 118 128 L 123 128" fill="none" stroke="#ea580c" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
            {/* Mouth */}
            <ellipse className={`avatar-mouth ${isSpeaking ? "mouth-speaking" : ""}`} cx="120" cy="144" rx={isSpeaking ? "8" : "6"} ry={isSpeaking ? "5" : "2"} fill="#881337" />
          </g>
        );

      case "captain_smith":
        return (
          <g>
            {/* Naval Commodore Reefer Jacket */}
            <path d="M 20 205 Q 120 175 220 205 L 230 260 L 10 260 Z" fill="#0f172a" stroke="#1e293b" strokeWidth="2" />
            {/* Brass buttons */}
            <circle cx="105" cy="205" r="4" fill="#eab308" />
            <circle cx="105" cy="225" r="4" fill="#eab308" />
            <circle cx="135" cy="205" r="4" fill="#eab308" />
            <circle cx="135" cy="225" r="4" fill="#eab308" />
            {/* Head */}
            <ellipse cx="120" cy="120" rx="44" ry="50" fill="#fed7aa" />
            {/* Captain's Peaked Cap with Gold Oak Leaves */}
            <path d="M 68 85 Q 120 60 172 85 L 176 96 Q 120 85 64 96 Z" fill="#0f172a" />
            <path d="M 60 96 Q 120 88 180 96 L 178 102 Q 120 95 62 102 Z" fill="#020617" />
            {/* Gold Oak Leaf Cap Badge */}
            <circle cx="120" cy="80" r="7" fill="#eab308" />
            {/* White Full Beard & Mustache */}
            <path d="M 76 128 C 76 180, 164 180, 164 128 C 150 145, 90 145, 76 128 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
            {/* Resolute Eyes */}
            <ellipse className="avatar-eye" cx="104" cy="112" rx="3.5" ry="3.5" fill="#0284c7" />
            <ellipse className="avatar-eye" cx="136" cy="112" rx="3.5" ry="3.5" fill="#0284c7" />
            {/* Weathered Eyebrows */}
            <path d="M 94 102 Q 104 98 114 102" fill="none" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
            <path d="M 126 102 Q 136 98 146 102" fill="none" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
            {/* Nose */}
            <path d="M 120 110 L 118 124 L 123 124" fill="none" stroke="#ea580c" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
            {/* Speaking Mouth inside beard */}
            <ellipse className={`avatar-mouth ${isSpeaking ? "mouth-speaking" : ""}`} cx="120" cy="140" rx={isSpeaking ? "8" : "6"} ry={isSpeaking ? "5" : "2"} fill="#7f1d1d" />
          </g>
        );

      case "thomas_andrews":
        return (
          <g>
            {/* Edwardian 3-piece Suit */}
            <path d="M 25 205 Q 120 175 215 205 L 225 260 L 15 260 Z" fill="#292524" />
            {/* Waistcoat & Gold Watch Chain */}
            <polygon points="105,178 135,178 120,205" fill="#f5f5f4" />
            <path d="M 95 215 Q 110 225 125 215" fill="none" stroke="#eab308" strokeWidth="2" />
            {/* Head */}
            <ellipse cx="120" cy="120" rx="43" ry="50" fill="#fde68a" opacity="0.9" />
            {/* Neat Edwardian Hair & Mustache */}
            <path d="M 74 105 Q 75 70 120 66 Q 165 70 166 105" fill="#44403c" />
            <path d="M 106 134 Q 120 131 134 134 Q 120 138 106 134" fill="#44403c" />
            {/* Serious, focused eyes */}
            <ellipse className="avatar-eye" cx="104" cy="114" rx="4" ry="4" fill="#1e293b" />
            <ellipse className="avatar-eye" cx="136" cy="114" rx="4" ry="4" fill="#1e293b" />
            {/* Eyebrows */}
            <path d="M 94 104 Q 104 100 114 104" fill="none" stroke="#44403c" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 126 104 Q 136 100 146 104" fill="none" stroke="#44403c" strokeWidth="2.5" strokeLinecap="round" />
            {/* Nose */}
            <path d="M 120 112 L 118 127 L 123 127" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
            {/* Mouth */}
            <ellipse className={`avatar-mouth ${isSpeaking ? "mouth-speaking" : ""}`} cx="120" cy="144" rx={isSpeaking ? "8" : "6"} ry={isSpeaking ? "5" : "2"} fill="#7f1d1d" />
          </g>
        );

      case "molly_brown":
        return (
          <g>
            {/* Edwardian Velvet Dress with Stole */}
            <path d="M 20 205 Q 120 175 220 205 L 230 260 L 10 260 Z" fill="#581c87" stroke="#6b21a8" strokeWidth="2" />
            {/* Gold Brooch */}
            <circle cx="120" cy="188" r="6" fill="#eab308" stroke="#ca8a04" strokeWidth="2" />
            {/* Head */}
            <ellipse cx="120" cy="125" rx="42" ry="48" fill="#fed7aa" />
            {/* Wide-Brim Edwardian Feathered Hat */}
            <ellipse cx="120" cy="80" rx="80" ry="24" fill="#3b0764" />
            <path d="M 60 70 Q 100 40 170 60" fill="none" stroke="#f472b6" strokeWidth="6" strokeLinecap="round" />
            {/* Fierce, warm eyes */}
            <ellipse className="avatar-eye" cx="104" cy="118" rx="4" ry="4" fill="#0f172a" />
            <ellipse className="avatar-eye" cx="136" cy="118" rx="4" ry="4" fill="#0f172a" />
            {/* Eyebrows */}
            <path d="M 94 108 Q 104 104 114 108" fill="none" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 126 108 Q 136 104 146 108" fill="none" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" />
            {/* Nose */}
            <path d="M 120 116 L 118 129 L 123 129" fill="none" stroke="#ea580c" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
            {/* Determined mouth */}
            <ellipse className={`avatar-mouth ${isSpeaking ? "mouth-speaking" : ""}`} cx="120" cy="145" rx={isSpeaking ? "8" : "6"} ry={isSpeaking ? "6" : "2.5"} fill="#9d174d" />
          </g>
        );

      case "armstrong":
        return (
          <g>
            {/* Apollo 11 Spacesuit (White with Mission Patch) */}
            <path d="M 20 205 Q 120 170 220 205 L 230 260 L 10 260 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
            {/* Blue Apollo Patch */}
            <circle cx="80" cy="215" r="9" fill="#1e3a8a" />
            <circle cx="80" cy="215" r="6" fill="#eab308" opacity="0.7" />
            {/* USA Flag on shoulder */}
            <rect x="175" y="210" width="16" height="10" fill="#dc2626" />
            <rect x="175" y="210" width="8" height="6" fill="#1e3a8a" />
            {/* Suit Neck Ring */}
            <ellipse cx="120" cy="180" rx="48" ry="14" fill="#94a3b8" stroke="#64748b" strokeWidth="3" />
            {/* Head */}
            <ellipse cx="120" cy="120" rx="42" ry="48" fill="#fed7aa" />
            {/* Snoopy Cap (Communications Headset) */}
            <path d="M 76 115 C 72 75, 168 75, 164 115" fill="#f8fafc" stroke="#334155" strokeWidth="2" />
            <rect x="70" y="110" width="10" height="20" fill="#334155" rx="3" />
            <rect x="160" y="110" width="10" height="20" fill="#334155" rx="3" />
            <path d="M 72 125 Q 95 140 110 135" fill="none" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
            {/* Calm, explorer eyes */}
            <ellipse className="avatar-eye" cx="104" cy="115" rx="4" ry="4" fill="#0284c7" />
            <ellipse className="avatar-eye" cx="136" cy="115" rx="4" ry="4" fill="#0284c7" />
            {/* Eyebrows */}
            <path d="M 94 105 Q 104 102 114 105" fill="none" stroke="#713f12" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 126 105 Q 136 102 146 105" fill="none" stroke="#713f12" strokeWidth="2.5" strokeLinecap="round" />
            {/* Nose */}
            <path d="M 120 114 L 118 128 L 123 128" fill="none" stroke="#ea580c" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
            {/* Humble confident smile */}
            <ellipse className={`avatar-mouth ${isSpeaking ? "mouth-speaking" : ""}`} cx="120" cy="144" rx={isSpeaking ? "8" : "6"} ry={isSpeaking ? "5" : "2"} fill="#881337" />
          </g>
        );

      case "buzz_aldrin":
        return (
          <g>
            {/* Spacesuit with Gold Connectors */}
            <path d="M 20 205 Q 120 170 220 205 L 230 260 L 10 260 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
            {/* Oxygen hose ports (Red and Blue) */}
            <circle cx="85" cy="210" r="6" fill="#ef4444" stroke="#991b1b" strokeWidth="2" />
            <circle cx="85" cy="225" r="6" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="2" />
            {/* Neck Ring */}
            <ellipse cx="120" cy="180" rx="48" ry="14" fill="#94a3b8" stroke="#64748b" strokeWidth="3" />
            {/* Head */}
            <ellipse cx="120" cy="120" rx="44" ry="50" fill="#fed7aa" />
            {/* Snoopy Cap */}
            <path d="M 74 115 C 70 75, 170 75, 166 115" fill="#f8fafc" stroke="#334155" strokeWidth="2" />
            <rect x="68" y="110" width="10" height="20" fill="#334155" rx="3" />
            <rect x="162" y="110" width="10" height="20" fill="#334155" rx="3" />
            <path d="M 72 125 Q 95 140 110 135" fill="none" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
            {/* Resolute, intense eyes */}
            <ellipse className="avatar-eye" cx="104" cy="114" rx="4" ry="4" fill="#1e293b" />
            <ellipse className="avatar-eye" cx="136" cy="114" rx="4" ry="4" fill="#1e293b" />
            {/* Eyebrows */}
            <path d="M 94 104 Q 104 100 114 104" fill="none" stroke="#713f12" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 126 104 Q 136 100 146 104" fill="none" stroke="#713f12" strokeWidth="2.5" strokeLinecap="round" />
            {/* Nose */}
            <path d="M 120 112 L 118 127 L 123 127" fill="none" stroke="#ea580c" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
            {/* Mouth */}
            <ellipse className={`avatar-mouth ${isSpeaking ? "mouth-speaking" : ""}`} cx="120" cy="144" rx={isSpeaking ? "8" : "6"} ry={isSpeaking ? "5" : "2"} fill="#881337" />
          </g>
        );

      case "margaret_hamilton":
        return (
          <g>
            {/* 1960s Professional Attire */}
            <path d="M 25 205 Q 120 175 215 205 L 225 260 L 15 260 Z" fill="#047857" stroke="#065f46" strokeWidth="2" />
            {/* MIT Apollo Badge */}
            <rect x="80" y="210" width="18" height="12" fill="#f8fafc" rx="2" />
            <rect x="82" y="212" width="6" height="8" fill="#dc2626" />
            {/* Head */}
            <ellipse cx="120" cy="122" rx="41" ry="47" fill="#fed7aa" />
            {/* Long 1960s Brown Hair */}
            <path d="M 68 110 C 60 70, 95 55, 120 55 C 145 55, 180 70, 172 110 C 182 160, 170 210, 160 220 C 150 180, 160 140, 158 115 C 145 85, 95 85, 82 115 C 80 140, 90 180, 80 220 C 70 210, 58 160, 68 110 Z" fill="#451a03" />
            {/* 1960s Cat-Eye Glasses */}
            <path d="M 88 110 Q 104 104 116 112 Q 104 122 88 116 Z" fill="none" stroke="#0f172a" strokeWidth="2.5" />
            <path d="M 152 110 Q 136 104 124 112 Q 136 122 152 116 Z" fill="none" stroke="#0f172a" strokeWidth="2.5" />
            <line x1="116" y1="112" x2="124" y2="112" stroke="#0f172a" strokeWidth="2" />
            {/* Sharp, brilliant eyes */}
            <ellipse className="avatar-eye" cx="103" cy="114" rx="3.5" ry="3.5" fill="#1e293b" />
            <ellipse className="avatar-eye" cx="137" cy="114" rx="3.5" ry="3.5" fill="#1e293b" />
            {/* Eyebrows */}
            <path d="M 94 104 Q 104 100 114 104" fill="none" stroke="#451a03" strokeWidth="2" strokeLinecap="round" />
            <path d="M 126 104 Q 136 100 146 104" fill="none" stroke="#451a03" strokeWidth="2" strokeLinecap="round" />
            {/* Nose */}
            <path d="M 120 114 L 118 126 L 123 126" fill="none" stroke="#ea580c" strokeWidth="1.8" strokeLinecap="round" opacity="0.4" />
            {/* Confident smile */}
            <ellipse className={`avatar-mouth ${isSpeaking ? "mouth-speaking" : ""}`} cx="120" cy="144" rx={isSpeaking ? "8" : "6"} ry={isSpeaking ? "5" : "2.5"} fill="#be123c" />
          </g>
        );

      default:
        return (
          <g>
            <circle cx="120" cy="120" r="50" fill="#475569" />
            <path d="M 30 220 Q 120 180 210 220" stroke="#64748b" strokeWidth="4" fill="none" />
          </g>
        );
    }
  };

  return (
    <div className={`character-avatar-container ${className} ${isSpeaking ? "character-speaking" : "character-idle"}`}>
      <svg
        viewBox="0 0 240 260"
        width={width}
        height={height}
        className="character-svg"
      >
        <defs>
          <filter id="avatar-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="8" stdDeviation="12" floodColor="rgba(0,0,0,0.6)" />
          </filter>
        </defs>
        <g filter="url(#avatar-glow)" className="character-body-group">
          {renderAvatarDetails()}
        </g>
      </svg>
    </div>
  );
}
