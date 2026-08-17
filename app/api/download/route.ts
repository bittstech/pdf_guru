import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2Client, BUCKET_NAME } from "@/lib/r2";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const key = request.nextUrl.searchParams.get("key");

  if (!key) {
    return Response.json({ error: "Missing key parameter" }, { status: 400 });
  }

  try {
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });

    // Sign URL valid for 5 minutes
    const signedUrl = await getSignedUrl(r2Client, command, {
      expiresIn: 300,
    });

    return Response.json({ url: signedUrl });
  } catch (err) {
    console.error("Download error:", err);
    return Response.json(
      { error: "Failed to generate download URL", detail: String(err) },
      { status: 500 }
    );
  }
}
