import { sendContactEmails } from "@/lib/contact-mail/send";
import { mailbox } from "@/lib/contact-mail/templates";
import { after, NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { verifyTurnstileToken } from "@/lib/security/turnstile";

interface ContactRequestBody {
  fullName: string;
  companyName?: string;
  email: string;
  phoneCountryCode?: string;
  phone?: string;
  country: string;
  industry: string;
  solution: string;
  goals: string;
  turnstileToken?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: ContactRequestBody = await request.json();

    const {
      fullName,
      companyName,
      email,
      phoneCountryCode,
      phone,
      country,
      industry,
      solution,
      goals,
      turnstileToken,
    } = body;

    // Validate required fields
    if (!fullName || !fullName.trim()) {
      return NextResponse.json(
        { error: "Full Name is required." },
        { status: 400 }
      );
    }

    if (!email || !email.trim()) {
      return NextResponse.json(
        { error: "Business Email is required." },
        { status: 400 }
      );
    }

    if (!mailbox.safeParse(email).success) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    if (!country || !country.trim()) {
      return NextResponse.json(
        { error: "Please select your country." },
        { status: 400 }
      );
    }

    if (!industry || !industry.trim()) {
      return NextResponse.json(
        { error: "Please select your industry." },
        { status: 400 }
      );
    }

    if (!solution || !solution.trim()) {
      return NextResponse.json(
        { error: "Please select an interested solution." },
        { status: 400 }
      );
    }

    if (!goals || !goals.trim()) {
      return NextResponse.json(
        { error: "Please provide details about your project or requirements." },
        { status: 400 }
      );
    }

    // Every submission must be verified by Cloudflare on the server.
    const clientIp = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined;
    const turnstileResult = await verifyTurnstileToken(turnstileToken || "", clientIp);
    if (!turnstileResult.success) {
      return NextResponse.json(
        { code: "TURNSTILE_VERIFICATION", error: turnstileResult.error || "Security verification failed. Please try again." },
        { status: turnstileResult.unavailable || turnstileResult.errorCodes?.includes("configuration-error") ? 503 : 400 }
      );
    }

    const fullPhoneNumber = phone && phone.trim() 
      ? `${phoneCountryCode || "+971"} ${phone.trim()}`
      : "Not provided";

    const data = {
        name: fullName.trim(),
        companyName: companyName?.trim() || null,
        email: email.trim(),
        phone: fullPhoneNumber,
        country: country.trim(),
        industry: industry.trim(),
        productName: solution.trim(),
        goals: goals.trim(),
        source: "contact_form",
        verified: true,
    };
    const lead = await prisma.customer.create({ data, select: { id: true } });
    after(() => sendContactEmails(data, lead.id));

    return NextResponse.json({
      success: true,
      message: "Thank you for reaching out. Our team has received your enquiry and will respond within 24 hours.",
    });
  } catch (error: unknown) {
    const code = typeof error === "object" && error && "code" in error ? error.code : undefined;
    console.error("[CONTACT_API_ERROR]", { name: error instanceof Error ? error.name : "UnknownError", code });
    return NextResponse.json(
      { error: "We could not save your enquiry. Please try again, or email info@najhumgroup.com." },
      { status: 500 }
    );
  }
}
