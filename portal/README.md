# COMELEC Services Frontend POC

This is a proof-of-concept (POC) for the Commission on Elections (COMELEC) services portal. The project showcases voter registration, election information, and service guidance with a modernized interface.

## Features

- **Responsive Design**: Works seamlessly across desktop, tablet, and mobile devices
- **3-Slide Carousel**: Auto-advancing hero section with smooth transitions
- **Essential Services**: Highlighted COMELEC service cards with bold visuals
- **Interactive Elements**:
  - Hover effects on cards (rise animation)
  - Hover effects on footer links (slide right)
  - Smooth transitions throughout
- **Official Branding**: COMELEC logo, blue/yellow palette, and updated typography

## Tech Stack

- **Framework**: Next.js 16.0.3 (App Router)
- **Language**: TypeScript 5.9.3
- **Styling**: Tailwind CSS 3.4.18
- **UI**: React 19.2.0
- **Icons**: Font Awesome 6.4.0

## Prerequisites

Before you begin, ensure you have the following installed on your machine:

- **Node.js**: Version 18.0.0 or higher ([Download here](https://nodejs.org/))
- **npm**: Version 9.0.0 or higher (comes with Node.js)
- **Git**: For cloning the repository ([Download here](https://git-scm.com/))

To check if you have these installed, run:

```bash
node --version
npm --version
git --version
```

## Setup Instructions

Follow these steps to set up and run the project on your local machine:

### 1. Clone the Repository

```bash
git clone https://github.com/NatoKim-WSG/frontend_poc.git
cd frontend_poc
```

### 2. Install Dependencies

Install all required packages:

```bash
npm install
```

### 3. Run the Development Server

Start the development server:

```bash
npm run dev
```

The application will be available at:
```
http://localhost:3000
```

### 4. Build for Production (Optional)

To create an optimized production build:

```bash
npm run build
```

Then start the production server:

```bash
npm start
```

## Project Structure

```
frontend_poc/
├── app/
│   ├── layout.tsx          # Root layout with Font Awesome and fonts
│   ├── page.tsx            # Homepage
│   └── globals.css         # Global styles and design tokens
├── components/
│   ├── Home/               # Home page sections
│   ├── About/              # About COMELEC sections
│   ├── Branches/           # Field office locator
│   ├── ApplyNow/           # Voter services portal
│   ├── FAQs/               # FAQ sections and contact
│   └── ...                 # Other feature components
├── public/
│   └── comelec-logo-v2.png # COMELEC official logo
├── package.json            # Dependencies and scripts
├── tsconfig.json           # TypeScript configuration
├── tailwind.config.ts      # Tailwind CSS configuration
├── postcss.config.js       # PostCSS configuration
└── README.md               # This file
```

## Available Scripts

- `npm run dev` - Starts the development server on port 3000
- `npm run build` - Creates an optimized production build
- `npm start` - Runs the production server
- `npm run lint` - Runs ESLint to check for code issues

## Features Breakdown

### 1. Header Component
- Government branding (Republic of the Philippines, COMELEC)
- COMELEC logo with official seal
- Desktop navigation menu
- Contact information (phone, email)
- Sticky positioning for better UX

### 2. Hero Carousel
- 3 slides with auto-advance (5 seconds)
- Smooth fade transitions (1000ms)
- Clickable navigation dots
- Updated COMELEC service messaging

### 3. Essential Services
- Voter Registration
- Election Updates
- Overseas Voting Support
- Bold service cards and icons

### 4. Footer
- 4-column layout (Quick Links, Services, Resources, Contact)
- Yellow section headings with underlines
- Hover effects on links (slide right)
- COMELEC seal and description
- Updated contact details and social link

## Customization

### Colors
The project uses a COMELEC-inspired palette:
- Blue: `#0b3a79`
- Deep Blue: `#08264f`
- Yellow: `#f6c21f`
- Soft Blue: `#d9e6ff`

### Fonts
- **Headings**: Bebas Neue
- **Body**: Source Sans 3

## Troubleshooting

### Port Already in Use
If port 3000 is already in use, you can specify a different port:

```bash
npm run dev -- -p 3001
```

### Build Errors
If you encounter build errors, try:

1. Delete node_modules and reinstall:
```bash
rmdir /s /q node_modules
npm install
```

2. Clear Next.js cache:
```bash
rmdir /s /q .next
npm run dev
```

### TypeScript Errors
Ensure you're using Node.js version 18 or higher and TypeScript 5.x.

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Contributing

This is a proof-of-concept project. For contributions or suggestions, please contact the repository owner.

## License

This project is for demonstration purposes only. All COMELEC branding and official information are property of the Commission on Elections, Philippines.

## Contact

For questions or support:
- Email: info@comelec.gov.ph
- Phone: +63 (02) 8521-5390 / +63 (02) 8521-6659

---

**Note**: This is a frontend POC and does not include backend functionality or actual COMELEC transaction processing capabilities.
