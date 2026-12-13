import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import {
  Phone,
  Mail,
  MessageCircle,
  HelpCircle,
} from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/help")({
  component: Help,
});

function Help() {
    const [openFaq, setOpenFaq] = useState<number | null>(null);
  return (
    <div className="phone-frame flex flex-col bg-background">
      <TopBar title="Help & Support" />

      <div className="p-4 space-y-3">

        <a
          href="tel:9682246807"
          className="flex items-center gap-3 rounded-2xl bg-card p-4 border"
        >
          <Phone className="h-5 w-5 text-primary" />
          <div>
            <div className="font-semibold">
              Call Support
            </div>
            <div className="text-xs text-muted-foreground">
              +91 9682246807
            </div>
          </div>
        </a>

        <a
          href="mailto:support@gharkakhana.in"
          className="flex items-center gap-3 rounded-2xl bg-card p-4 border"
        >
          <Mail className="h-5 w-5 text-primary" />
          <div>
            <div className="font-semibold">
              Email Support
            </div>
            <div className="text-xs text-muted-foreground">
              support@gharkakhana.in
            </div>
          </div>
        </a>

        <a
          href="https://wa.me/919682246807"
          target="_blank"
          className="flex items-center gap-3 rounded-2xl bg-card p-4 border"
        >
          <MessageCircle className="h-5 w-5 text-primary" />
          <div>
            <div className="font-semibold">
              WhatsApp Support
            </div>
            <div className="text-xs text-muted-foreground">
              Chat with us
            </div>
          </div>
        </a>

        <div className="mt-5">
          <h3 className="font-bold mb-3">
            Frequently Asked Questions
          </h3>
          <div className="space-y-2">
  {[
    {
      q: "How do rewards work?",
      a: "Earn coins from orders, reviews and referrals.",
    },
    {
      q: "How can I become a Home Chef?",
      a: "Apply through the Home Chef Dashboard.",
    },
    {
      q: "How do I track my order?",
      a: "Open Orders → Track Order.",
    },
  ].map((faq, index) => (
    <div
      key={index}
      className="rounded-xl border p-3"
    >
      <button
        onClick={() =>
          setOpenFaq(
            openFaq === index ? null : index
          )
        }
        className="w-full text-left font-semibold"
      >
        {faq.q}
      </button>

      {openFaq === index && (
        <div className="mt-2 text-sm text-muted-foreground">
          {faq.a}
        </div>
      )}
    </div>
  ))}
</div>
<button
  onClick={() =>
    window.open(
      "mailto:support@gharkakhana.in?subject=Issue Report"
    )
  }
  className="w-full mt-4 rounded-xl bg-red-500 text-white py-3 font-semibold"
>
  Report an Issue
</button>

            
 <div className="text-center text-xs text-muted-foreground mt-6">
  GharKaKhana v1.0
</div>
          </div>
        </div>
      </div>
    
  );
}