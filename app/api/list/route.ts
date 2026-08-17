import { ListObjectsV2Command } from "@aws-sdk/client-s3";
import { r2Client, BUCKET_NAME } from "@/lib/r2";

export const dynamic = "force-dynamic";

export type FileItem = {
  key: string;
  size: number;
  lastModified: string;
  filename: string;
};

export type FilesTree = {
  [category: string]: {
    [subcategory: string]: FileItem[];
  };
};

export async function GET() {
  try {
    const command = new ListObjectsV2Command({
      Bucket: BUCKET_NAME,
    });

    const allObjects: FileItem[] = [];
    let continuationToken: string | undefined;

    // Paginate through all objects
    do {
      const response = await r2Client.send(
        new ListObjectsV2Command({
          Bucket: BUCKET_NAME,
          ContinuationToken: continuationToken,
        })
      );

      for (const obj of response.Contents ?? []) {
        if (!obj.Key) continue;
        const parts = obj.Key.split("/");
        if (parts.length < 3) continue; // skip keys that aren't category/subcategory/file
        allObjects.push({
          key: obj.Key,
          size: obj.Size ?? 0,
          lastModified: obj.LastModified?.toISOString() ?? "",
          filename: parts[parts.length - 1],
        });
      }

      continuationToken = response.IsTruncated
        ? response.NextContinuationToken
        : undefined;
    } while (continuationToken);

    // Group into nested structure: { category: { subcategory: [files] } }
    const tree: FilesTree = {};
    for (const item of allObjects) {
      const parts = item.key.split("/");
      const category = parts[0];
      const subcategory = parts[1];

      if (!tree[category]) tree[category] = {};
      if (!tree[category][subcategory]) tree[category][subcategory] = [];
      tree[category][subcategory].push(item);
    }

    return Response.json({ tree });
  } catch (err) {
    console.error("List error:", err);
    return Response.json(
      { error: "Failed to list files", detail: String(err) },
      { status: 500 }
    );
  }
}
