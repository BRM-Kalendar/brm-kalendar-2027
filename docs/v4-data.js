const REGION=new Set(["HR","SI","RS","BA","MK","HU","AT"]);
const ISO_COUNTRIES={"AW": "Aruba", "AF": "Afghanistan", "AO": "Angola", "AI": "Anguilla", "AX": "Åland Islands", "AL": "Albania", "AD": "Andorra", "AE": "United Arab Emirates", "AR": "Argentina", "AM": "Armenia", "AS": "American Samoa", "AQ": "Antarctica", "TF": "French Southern Territories", "AG": "Antigua and Barbuda", "AU": "Australia", "AT": "Austria", "AZ": "Azerbaijan", "BI": "Burundi", "BE": "Belgium", "BJ": "Benin", "BQ": "Bonaire, Sint Eustatius and Saba", "BF": "Burkina Faso", "BD": "Bangladesh", "BG": "Bulgaria", "BH": "Bahrain", "BS": "Bahamas", "BA": "Bosnia and Herzegovina", "BL": "Saint Barthélemy", "BY": "Belarus", "BZ": "Belize", "BM": "Bermuda", "BO": "Bolivia, Plurinational State of", "BR": "Brazil", "BB": "Barbados", "BN": "Brunei Darussalam", "BT": "Bhutan", "BV": "Bouvet Island", "BW": "Botswana", "CF": "Central African Republic", "CA": "Canada", "CC": "Cocos (Keeling) Islands", "CH": "Switzerland", "CL": "Chile", "CN": "China", "CI": "Côte d'Ivoire", "CM": "Cameroon", "CD": "Congo, The Democratic Republic of the", "CG": "Congo", "CK": "Cook Islands", "CO": "Colombia", "KM": "Comoros", "CV": "Cabo Verde", "CR": "Costa Rica", "CU": "Cuba", "CW": "Curaçao", "CX": "Christmas Island", "KY": "Cayman Islands", "CY": "Cyprus", "CZ": "Czechia", "DE": "Germany", "DJ": "Djibouti", "DM": "Dominica", "DK": "Denmark", "DO": "Dominican Republic", "DZ": "Algeria", "EC": "Ecuador", "EG": "Egypt", "ER": "Eritrea", "EH": "Western Sahara", "ES": "Spain", "EE": "Estonia", "ET": "Ethiopia", "FI": "Finland", "FJ": "Fiji", "FK": "Falkland Islands (Malvinas)", "FR": "France", "FO": "Faroe Islands", "FM": "Micronesia, Federated States of", "GA": "Gabon", "GB": "United Kingdom", "GE": "Georgia", "GG": "Guernsey", "GH": "Ghana", "GI": "Gibraltar", "GN": "Guinea", "GP": "Guadeloupe", "GM": "Gambia", "GW": "Guinea-Bissau", "GQ": "Equatorial Guinea", "GR": "Greece", "GD": "Grenada", "GL": "Greenland", "GT": "Guatemala", "GF": "French Guiana", "GU": "Guam", "GY": "Guyana", "HK": "Hong Kong", "HM": "Heard Island and McDonald Islands", "HN": "Honduras", "HR": "Croatia", "HT": "Haiti", "HU": "Hungary", "ID": "Indonesia", "IM": "Isle of Man", "IN": "India", "IO": "British Indian Ocean Territory", "IE": "Ireland", "IR": "Iran, Islamic Republic of", "IQ": "Iraq", "IS": "Iceland", "IL": "Israel", "IT": "Italy", "JM": "Jamaica", "JE": "Jersey", "JO": "Jordan", "JP": "Japan", "KZ": "Kazakhstan", "KE": "Kenya", "KG": "Kyrgyzstan", "KH": "Cambodia", "KI": "Kiribati", "KN": "Saint Kitts and Nevis", "KR": "Korea, Republic of", "KW": "Kuwait", "LA": "Lao People's Democratic Republic", "LB": "Lebanon", "LR": "Liberia", "LY": "Libya", "LC": "Saint Lucia", "LI": "Liechtenstein", "LK": "Sri Lanka", "LS": "Lesotho", "LT": "Lithuania", "LU": "Luxembourg", "LV": "Latvia", "MO": "Macao", "MF": "Saint Martin (French part)", "MA": "Morocco", "MC": "Monaco", "MD": "Moldova, Republic of", "MG": "Madagascar", "MV": "Maldives", "MX": "Mexico", "MH": "Marshall Islands", "MK": "North Macedonia", "ML": "Mali", "MT": "Malta", "MM": "Myanmar", "ME": "Montenegro", "MN": "Mongolia", "MP": "Northern Mariana Islands", "MZ": "Mozambique", "MR": "Mauritania", "MS": "Montserrat", "MQ": "Martinique", "MU": "Mauritius", "MW": "Malawi", "MY": "Malaysia", "YT": "Mayotte", "NA": "Namibia", "NC": "New Caledonia", "NE": "Niger", "NF": "Norfolk Island", "NG": "Nigeria", "NI": "Nicaragua", "NU": "Niue", "NL": "Netherlands", "NO": "Norway", "NP": "Nepal", "NR": "Nauru", "NZ": "New Zealand", "OM": "Oman", "PK": "Pakistan", "PA": "Panama", "PN": "Pitcairn", "PE": "Peru", "PH": "Philippines", "PW": "Palau", "PG": "Papua New Guinea", "PL": "Poland", "PR": "Puerto Rico", "KP": "Korea, Democratic People's Republic of", "PT": "Portugal", "PY": "Paraguay", "PS": "Palestine, State of", "PF": "French Polynesia", "QA": "Qatar", "RE": "Réunion", "RO": "Romania", "RU": "Russian Federation", "RW": "Rwanda", "SA": "Saudi Arabia", "SD": "Sudan", "SN": "Senegal", "SG": "Singapore", "GS": "South Georgia and the South Sandwich Islands", "SH": "Saint Helena, Ascension and Tristan da Cunha", "SJ": "Svalbard and Jan Mayen", "SB": "Solomon Islands", "SL": "Sierra Leone", "SV": "El Salvador", "SM": "San Marino", "SO": "Somalia", "PM": "Saint Pierre and Miquelon", "RS": "Serbia", "SS": "South Sudan", "ST": "Sao Tome and Principe", "SR": "Suriname", "SK": "Slovakia", "SI": "Slovenia", "SE": "Sweden", "SZ": "Eswatini", "SX": "Sint Maarten (Dutch part)", "SC": "Seychelles", "SY": "Syrian Arab Republic", "TC": "Turks and Caicos Islands", "TD": "Chad", "TG": "Togo", "TH": "Thailand", "TJ": "Tajikistan", "TK": "Tokelau", "TM": "Turkmenistan", "TL": "Timor-Leste", "TO": "Tonga", "TT": "Trinidad and Tobago", "TN": "Tunisia", "TR": "Türkiye", "TV": "Tuvalu", "TW": "Taiwan, Province of China", "TZ": "Tanzania, United Republic of", "UG": "Uganda", "UA": "Ukraine", "UM": "United States Minor Outlying Islands", "UY": "Uruguay", "US": "United States", "UZ": "Uzbekistan", "VA": "Holy See (Vatican City State)", "VC": "Saint Vincent and the Grenadines", "VE": "Venezuela, Bolivarian Republic of", "VG": "Virgin Islands, British", "VI": "Virgin Islands, U.S.", "VN": "Viet Nam", "VU": "Vanuatu", "WF": "Wallis and Futuna", "WS": "Samoa", "YE": "Yemen", "ZA": "South Africa", "ZM": "Zambia", "ZW": "Zimbabwe", "XX": "Unknown"};
const MAJOR_SEED=[{"id": "major:pbp:2027", "c": "FR", "date": "2027-08-22", "endDate": "2027-08-26", "k": 1200, "actual": 1220, "elev": 11000, "t": "Rambouillet – Paris–Brest–Paris", "p": "Audax Club Parisien", "type": "pbp", "major": "pbp", "surface": "road", "page": "https://www.paris-brest-paris.org/en/", "registrationInfo": "https://www.paris-brest-paris.org/en/get-ready/", "regOpen": "2027-05-29", "regClose": "2027-07-04", "preOpen": "2027-01-16", "source": "organizer", "elevSource": "PBP (EN)"}, {"id": "major:miglia:2028", "c": "IT", "date": "2028-08-16", "endDate": "2028-08-21", "k": 1600, "t": "1001 Miglia Italia", "p": "1001 Miglia Italia", "type": "lrm", "major": "miglia", "surface": "unknown", "page": "https://1001migliaitalia.it/1001-miglia-2028/", "registrationInfo": "https://1001migliaitalia.it/1001-miglia-2028/", "source": "organizer", "dateSource": "https://1001migliaitalia.it/road-to-2028/"}, {"id": "major:lel:2029", "c": "GB", "date": "2029-08-05", "k": 1530, "t": "London–Edinburgh–London", "p": "London Edinburgh London", "type": "lrm", "major": "lel", "surface": "road", "page": "https://londonedinburghlondon.com/faq", "registrationInfo": "https://londonedinburghlondon.com/enter", "preOpen": "2027-11-05", "regOpen": "2029-01-05", "source": "organizer"}];
const EUROPE=new Set("AL AD AT BA BE BG BY CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SK SM TR UA VA".split(" "));

const FEATURED_ULTRAS = [
  {
    "id": "ultra:croultra:2027",
    "c": "HR",
    "t": "CroULTRA24 · Oriovac",
    "p": "CroULTRA24",
    "clubName": "CroULTRA24",
    "date": "2027-05-28",
    "endDate": "2027-05-29",
    "k": 0,
    "type": "ultra",
    "internationalOnly": true,
    "timedStarts": [
      {"hours": 24, "date": "2027-05-28", "time": "18:00"},
      {"hours": 12, "date": "2027-05-29", "time": "06:00"},
      {"hours": 6, "date": "2027-05-29", "time": "12:00"}
    ],
    "startLocation": "Oriovac",
    "surface": "road",
    "page": "https://croultra.com/",
    "pageVerified": true,
    "registrationInfo": "https://croultra.com/register/",
    "regClose": "2027-05-27",
    "route": "https://croultra.com/timetable-pricing/",
    "routeKind": "page",
    "source": "organizer"
  },
  {
    "id": "ultra:northcape:2027",
    "c": "IT",
    "date": "2027-07-24",
    "t": "NorthCape4000 · Rovereto – Nordkapp",
    "p": "NorthCape4000",
    "k": 4000,
    "type": "ultra",
    "surface": "road",
    "page": "https://www.northcape4000.com/",
    "registrationInfo": "https://www.northcape4000.com/registration/",
    "alternateStart": {
      "date": "2027-07-29",
      "place": "Berlin"
    },
    "source": "organizer"
  }
];
