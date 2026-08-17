import { PutObjectCommand } from "@aws-sdk/client-s3";
import { r2Client, BUCKET_NAME } from "@/lib/r2";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const file = formData.get("file") as File | null;
    const category = formData.get("category") as string | null;
    const subcategory = formData.get("subcategory") as string | null;

    if (!file) {
      return Response.json({ error: "No file provided" }, { status: 400 });
    }
    if (!category || !subcategory) {
      return Response.json(
        { error: "Category and subcategory are required" },
        { status: 400 }
      );
    }
    if (file.type !== "application/pdf") {
      return Response.json(
        { error: "Only PDF files are allowed" },
        { status: 400 }
      );
    }
    const MAX_SIZE = 20 * 1024 * 1024; // 20 MB
    if (file.size > MAX_SIZE) {
      return Response.json(
        { error: "File exceeds 20 MB limit" },
        { status: 400 }
      );
    }

    // Build key: "class-10/maths/filename.pdf"
    const categorySlug = category.toLowerCase().replace(/\s+/g, "-");
    const subcategorySlug = subcategory.toLowerCase().replace(/\s+/g, "-");
    const sanitizedFilename = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const key = `${categorySlug}/${subcategorySlug}/${sanitizedFilename}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    await r2Client.send(
      new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
        Body: buffer,
        ContentType: "application/pdf",
        ContentLength: file.size,
      })
    );

    return Response.json({ success: true, key });
  } catch (err) {
    console.error("Upload error:", err);
    return Response.json(
      { error: "Upload failed", detail: String(err) },
      { status: 500 }
    );
  }
}
