import { useEffect, useState } from "react";
import { AnnouncementFeed } from "../../components/announcements/AnnouncementFeed";
import { useApi } from "../../lib/api";

type Announcement = {
  _id: string;
  title: string;
  body: string;
  createdAt: string;
  authorId?: { name: string; role: string } | string;
};

export function StudentAnnouncements() {
  const api = useApi();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  useEffect(() => {
    void api<{ announcements: Announcement[] }>("/announcements").then((d) =>
      setAnnouncements(d.announcements ?? [])
    );
  }, [api]);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-ink-900">Announcements</h2>
      <AnnouncementFeed announcements={announcements} />
    </div>
  );
}