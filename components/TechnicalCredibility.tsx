import Link from "next/link";
import {
  Gauge,
  ShieldCheck,
  MousePointerClick,
  ExternalLink,
} from "lucide-react";
import { ArrowRight } from "@/components/ui/icons";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function TechnicalCredibility() {
  return (
    <section
      id="credibility"
      className="w-full bg-[#faf8f5] py-20 sm:py-24 px-6 sm:px-10 md:px-16 lg:px-24 border-t border-gray-200/80"
    >
      <div className="max-w-6xl mx-auto w-full">
        {/* Header */}
        <div className="mb-14 text-center md:text-left">
          <Badge variant="secondary" className="mb-3">
            Technical Foundations
          </Badge>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold tracking-tight text-[#0b131e] mb-4">
            Your Website Is Part of Your Marketing
          </h2>

          <p className="text-base sm:text-lg text-gray-600 max-w-2xl font-light leading-relaxed">
            Your website supports almost every part of your digital presence.
            Its performance, structure, accessibility, and usability influence
            how people discover your business and experience it. We pay
            attention to these foundations so your marketing efforts have a
            stronger platform to build on.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Supporting Principles */}
          <div className="lg:col-span-12 flex flex-col">
            <Card
              variant="tactile"
              className="p-7 h-full flex flex-col justify-between"
            >
              <CardHeader className="p-0 pb-3">
                <Badge variant="amber" className="mb-2">
                  The Technical Foundation
                </Badge>

                <CardTitle className="text-xl text-[#0b131e]">
                  What Makes a Website Work Better?
                </CardTitle>
              </CardHeader>

              <CardContent className="p-0 space-y-5 text-xs sm:text-sm text-gray-600 font-light leading-relaxed">
                <div className="flex items-start gap-3">
                  <Gauge className="w-5 h-5 text-[#d99b00] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-gray-900 font-medium block mb-1">
                      Performance & Usability
                    </strong>
                    A responsive, fast-loading experience helps visitors access
                    information and interact with your business without
                    unnecessary friction.
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#d99b00] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-gray-900 font-medium block mb-1">
                      Structure & Search Accessibility
                    </strong>
                    Clear site architecture, accessible content, and sound
                    technical foundations help search engines discover and
                    understand your website.
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MousePointerClick className="w-5 h-5 text-[#d99b00] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-gray-900 font-medium block mb-1">
                      User Journey & Conversion
                    </strong>
                    Clear messaging, useful landing pages, and intuitive
                    navigation help visitors understand your offering and take
                    the next step.
                  </div>
                </div>
              </CardContent>

              <CardFooter className="p-0 pt-5 mt-5 border-t border-gray-100">
                <span className="text-xs text-gray-600 font-mono">
                  Technical quality is part of the bigger growth picture.
                </span>
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
