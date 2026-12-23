"use client";

import React from "react";
import Image from "next/image";
import footerLogo from "@/public/alfa-gulf-footer-transparent.png";
import { DEPARTMENT_CONTACTS } from "@/data/contact";
import {
  Mail,
  Phone,
  MapPin,
} from "lucide-react";
import {
  TextHoverEffect,
  FooterBackgroundGradient,
} from "@/components/ui/hover-footer";

export function HoverFooter() {
  const footerLinks = [
    {
      title: "Sectors",
      links: [
        { label: "Commercial Megastructures", href: "/#sectors" },
        { label: "Heavy Industrial & Petrochemical", href: "/#sectors" },
        { label: "Sustainable Residential Communities", href: "/#sectors" },
        { label: "Infrastructure & Civil Engineering", href: "/#sectors" },
        { label: "Turnkey MEP & Fireproofing", href: "/#sectors" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About Alfa Gulf", href: "/about-us" },
        { label: "Featured Projects", href: "/#projects" },
        { label: "Saudi Vision 2030", href: "/#vision2030" },
        { label: "Maintenance & AMCs", href: "/services/it-solutions/managed-services" },
      ],
    },
  ];

  const contactInfo = [
    {
      icon: <Phone size={18} className="text-brand" />,
      text: "+966534979774",
      href: "tel:+966534979774",
    },
    {
      icon: <MapPin size={18} className="text-brand" />,
      text: "Al Khobar, Kingdom of Saudi Arabia",
    },
  ];

  return (
    <footer className="w-full bg-white relative h-fit overflow-hidden text-slate-800 pt-10 pb-2 sm:pt-12 sm:pb-3 lg:pt-16 lg:pb-4">
      <div className="site-container z-40 relative">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] gap-12 md:gap-8 lg:gap-12 pb-12">
          {/* Brand section */}
          <div className="flex flex-col space-y-4">
            <Image
              src={footerLogo}
              alt="Alfa Gulf Technologies & Construction Co. — Construction, IT & Trading"
              sizes="(max-width: 767px) 320px, (max-width: 1023px) 50vw, 320px"
              className="h-auto w-full max-w-[320px] object-contain"
            />
          </div>

          {/* Footer link sections */}
          {footerLinks.map((section) => (
            <div key={section.title}>
              <h4 className="text-slate-900 text-lg font-semibold mb-6">
                {section.title}
              </h4>
              <ul className="space-y-3">
                {section.links.map((link) => (
                  <li key={link.label} className="relative">
                    <a
                      href={link.href}
                      className="text-slate-600 hover:text-brand transition-colors text-sm"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Contact section */}
          <div>
            <h4 className="text-slate-900 text-lg font-semibold mb-6">
              Contact Us
            </h4>
            <ul className="space-y-4 text-sm text-slate-600">
              {DEPARTMENT_CONTACTS.map(({ label, email }) => (
                <li key={label}>
                  <a href={`mailto:${email}`} className="flex items-start gap-3 hover:text-brand transition-colors">
                    <Mail size={18} className="mt-0.5 shrink-0 text-brand" />
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-slate-900">{label}</span>
                      <span className="break-words">{email}</span>
                    </span>
                  </a>
                </li>
              ))}
              {contactInfo.map((item, i) => (
                <li key={i} className="flex items-center space-x-3">
                  {item.icon}
                  {item.href ? (
                    <a
                      href={item.href}
                      className="hover:text-brand transition-colors"
                    >
                      {item.text}
                    </a>
                  ) : (
                    <span>{item.text}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>


        {/* Social links and copyright above the decorative wordmark */}
        <div className="flex flex-col md:flex-row justify-between items-center text-sm space-y-4 md:space-y-0 mt-8 relative z-30">
          <nav aria-label="Company social profiles" className="flex items-center">
            <a
              href="https://www.linkedin.com/company/alfa-gulf-technologies-and-construction/"
              aria-label="ALFA GULF on LinkedIn"
              className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 font-medium text-slate-600 transition-colors hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <svg aria-hidden="true" className="size-5 fill-current" viewBox="0 0 24 24">
                <path d="M20.45 2H3.55C2.69 2 2 2.68 2 3.52v16.96c0 .84.69 1.52 1.55 1.52h16.9c.86 0 1.55-.68 1.55-1.52V3.52C22 2.68 21.31 2 20.45 2zM7.93 19.05H4.97V9.5h2.96v9.55zM6.45 8.2a1.72 1.72 0 1 1 0-3.44 1.72 1.72 0 0 1 0 3.44zm12.6 10.85h-2.96V14.4c0-1.11-.02-2.54-1.55-2.54-1.55 0-1.79 1.21-1.79 2.46v4.73H9.8V9.5h2.84v1.3h.04a3.1 3.1 0 0 1 2.8-1.54c3 0 3.57 1.98 3.57 4.54v5.25z" />
              </svg>
              LinkedIn
            </a>
            <a
              href="https://www.instagram.com/alfa.gulf/"
              aria-label="ALFA GULF on Instagram"
              className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 font-medium text-slate-600 transition-colors hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <svg aria-hidden="true" className="size-5 fill-current" viewBox="0 0 24 24">
                <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10m0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />
              </svg>
              Instagram
            </a>
          </nav>

          {/* Copyright */}
          <p className="text-center md:text-left text-slate-500 text-sm">
            &copy; {new Date().getFullYear()} ALFA GULF TECHNOLOGIES & CONSTRUCTION COMPANY. All rights reserved.
          </p>
        </div>

      </div>

      {/* Wordmark in its own row without overlapping the footer information */}
      <div className="w-full flex justify-center items-center h-16 sm:h-24 lg:h-28 mt-6 sm:mt-8 relative z-20 pointer-events-auto overflow-hidden">
        <TextHoverEffect text="ALFA GULF" className="w-full max-w-[1500px] px-2 sm:px-4 z-50" />
      </div>

      <FooterBackgroundGradient />
    </footer>
  );
}

export default HoverFooter;
