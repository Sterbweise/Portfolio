// src/data/experience.ts
// Professional experience data

import type { ExperienceEntry } from "../types";

/**
 * Professional experience entries
 * Listed in reverse chronological order (most recent first)
 */
export const experienceData: ExperienceEntry[] = [
  {
    id: "confidential-2025",
    title: "Founder & Lead Engineer",
    company: "Confidential",
    location: "Sydney, Australia",
    startDate: "Dec 2025",
    endDate: "Present",
    description: [
      "Architected a full-stack anti-censorship VPN platform with multi-protocol support (VLESS, Shadowsocks, Trojan) across global VPS nodes.",
      "Fine-tuned protocol security and optimized transports (XHTTP, gRPC, XVision) to outperform commercial VPNs on censorship resistance.",
      "Built a secure ASP.NET Core REST API (Clean Architecture, JWT auth) with PostgreSQL for node, user, and payment management.",
      "Implemented .NET Aspire cloud-native development with Docker artifact generation, CI/CD pipeline integration, and containerized deployment orchestration for the ASP.NET Core + React platform.",
    ],
    skills: ["ASP.NET Core", ".NET Aspire", "PostgreSQL", "React", "Docker", "CI/CD", "VLESS", "gRPC"],
  },
  {
    id: "sopra-steria-2024",
    title: "Software Engineer",
    company: "Sopra Steria",
    location: "Kuala Lumpur, Malaysia",
    startDate: "Sep 2024",
    endDate: "Oct 2025",
    description: [
      "Built C# (.NET 8) backends with normalized SQL Server (3NF) databases, boosting performance via indexing and query optimization.",
      "Developed secure ASP.NET Core RESTful APIs using Clean Architecture, JWT auth, input validation, and rate limiting.",
      "Set up CI/CD pipelines in Azure DevOps with automated builds, xUnit tests (85%+ coverage), Docker, and cloud deployments.",
      "Built responsive Angular frontend modules with optimized API call coordination, lazy loading, and efficient state management.",
    ],
    skills: ["C# / .NET 8", "ASP.NET Core", "SQL Server", "Angular", "Azure DevOps", "Docker", "xUnit"],
  },
  {
    id: "ast-2023",
    title: "Software Engineer",
    company: "AST",
    location: "Kuala Lumpur, Malaysia",
    startDate: "Dec 2023",
    endDate: "Aug 2024",
    description: [
      "Built a multi-threaded C# scoring engine with Python integration for quantitative, fundamental, and market analysis.",
      "Designed real-time ETL pipelines (REST/WebSocket) using PostgreSQL for persistence and Redis for caching to minimize data latency.",
      "Built a backtesting framework with walk-forward optimization to validate algorithmic strategies across diverse market conditions.",
      "Integrated real-time market data feeds with statistical models (regression, volatility) to deliver actionable quantitative insights.",
    ],
    skills: ["C# / .NET", "Python", "WebSocket", "ETL Pipelines", "PostgreSQL", "Redis"],
  },
  {
    id: "fives-syleps-2023",
    title: "Software Engineer",
    company: "Fives Syleps",
    location: "Lorient, France",
    startDate: "Feb 2023",
    endDate: "Nov 2023",
    description: [
      "Designed supply chain optimization algorithms using routing techniques, improving delivery efficiency and operational throughput.",
      "Built an enterprise WPF (MVVM) application for production tracking, integrating Entity Framework and LINQ for complex data operations.",
      "Built microservices for data ingestion, processing, and API exposure, containerized with Docker for scalable and portable deployments.",
      "Led Agile SDLC in Azure DevOps, managing sprint planning, Git versioning, automated testing pipelines, and CI/CD workflows.",
    ],
    skills: ["C# / .NET", "WPF (MVVM)", "Entity Framework", "LINQ", "Microservices", "Docker", "Azure DevOps"],
  },
  {
    id: "michelin-2022",
    title: "Data Analyst",
    company: "Michelin",
    location: "Clermont-Ferrand, France",
    startDate: "Apr 2022",
    endDate: "Jul 2022",
    description: [
      "Optimized Oracle PL/SQL procedures through query tuning and execution plan analysis, improving log processing reliability and throughput.",
      "Built a real-time C# WPF monitoring dashboard with live visualizations, enabling production teams to track machine status and KPIs.",
      "Automated IT operations using PowerShell and C# tools for Active Directory management, database maintenance, and system administration.",
      "Designed ETL processes and Power BI dashboards using DAX, delivering actionable operational metrics across multiple departments.",
    ],
    skills: ["Oracle PL/SQL", "C# / WPF", "PowerShell", "ETL", "Power BI", "DAX"],
  },
  {
    id: "michelin-2019",
    title: "Local Area Network Technician",
    company: "Michelin",
    location: "Clermont-Ferrand, France",
    startDate: "Mar 2019",
    endDate: "Jun 2019",
    description: [
      "Automated server maintenance using VBScript and batch scripting, ensuring high availability of critical production infrastructure.",
      "Configured Synology NAS systems for centralized storage, implementing backup strategies and access controls for production servers.",
      "Developed VBScript automation for rapid machine deployment, significantly reducing setup time and ensuring consistent configurations.",
      "Administered Active Directory Domain Services, managing user accounts, policies, and security settings for robust access control.",
      "Configured DNS, DHCP, TCP/IP, and remote access services, optimizing network performance and troubleshooting connectivity.",
    ],
    skills: [
      "Server Administration",
      "Automation (VBS)",
      "Synology NAS",
      "Active Directory (AD DS)",
      "DNS",
      "TCP/IP",
      "VNC / RDP",
      "Network Security",
    ],
  },
  {
    id: "mediapc-2018",
    title: "Computer Repair Technician",
    company: "MediaPC",
    location: "Clermont-Ferrand, France",
    startDate: "Apr 2018",
    endDate: "Apr 2018",
    description: [
      "Performed comprehensive hardware/software diagnostics on 15+ laptops, resolving component failures and configuration issues.",
      "Executed clean OS installations, driver configurations, and system optimizations to restore performance for residential and business clients.",
      "Removed malware and viruses using industry-standard tools, implementing preventive security measures to protect client systems.",
      "Delivered exceptional customer service, explaining technical issues clearly and ensuring client satisfaction with repair outcomes.",
    ],
    skills: [
      "Hardware Diagnostics",
      "Troubleshooting",
      "OS Installation",
      "Driver Configuration",
      "Malware Removal",
      "Data Recovery",
      "Customer Support",
      "Technical Documentation",
    ],
  },
];

/**
 * Get experience by ID
 */
export function getExperienceById(id: string): ExperienceEntry | undefined {
  return experienceData.find((exp) => exp.id === id);
}

/**
 * Get experiences by company
 */
export function getExperiencesByCompany(company: string): ExperienceEntry[] {
  return experienceData.filter((exp) =>
    exp.company.toLowerCase().includes(company.toLowerCase())
  );
}

/**
 * Get current position(s)
 */
export function getCurrentPositions(): ExperienceEntry[] {
  return experienceData.filter((exp) => exp.endDate === "Present");
}
