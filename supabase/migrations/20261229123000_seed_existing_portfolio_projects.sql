-- Import the three existing hard-coded portfolio projects into the CMS.
-- Matching slugs let the public page retain their bundled cover art and case-study
-- details while the admin manager gains editable database records.
insert into public.portfolio_projects (
  slug, title, category, description, overview, image_url, video_url, alt,
  period, earnings, rating, review, freelancer_response,
  sort_order, is_featured, is_published
)
values
(
  'tiktok-podcast-recap-editing',
  'TikTok Podcast Recap Video Editing',
  'Client Work',
  'A podcast episode recap shaped into a concise, informative TikTok video with motion graphics and audience-first storytelling.',
  'Edited and enhanced a TikTok recap video for a podcast episode. The brief called for motion graphics to illustrate key points, including maps with live routing animation and checklist pop-ups explaining how and when to build a tracking system. The edit also incorporated the podcast logo and an episode snapshot, with pacing and visual storytelling tailored to short-form viewing.',
  null, null,
  'Muchera Origin video editing portfolio cover for a podcast recap project',
  'Aug 13, 2025 – Aug 19, 2025',
  '$40 · Fixed price',
  5,
  'Esau made this experience very seamless. We agreed on everything really fast and got to work.
The video came out as i''d explained and the corrections and edits I needed were done on time.
What I really liked is the fact that he was also advising on what would work for our target audience which was a big plus because it mean''t he was creating with intention. I would definitely recommend!',
  null,
  10, true, true
),
(
  'how-to-get-clients-on-upwork',
  'How to Get Clients on Upwork',
  'Personal Projects',
  'A self-initiated short-form video sharing practical advice about finding clients on Upwork.',
  'A video created for my own social media platforms. It combines talking-head footage, animated graphics and text overlays to make the advice engaging and accessible. This is an independent personal project, not paid client work.',
  null, null,
  'Muchera Origin personal short-form video project cover',
  null, null, null, null, null,
  20, false, true
),
(
  'whey-protein-tiktok-reels-edit',
  'Engaging TikTok & Reels Edits',
  'Client Work',
  'A fast-paced short-form product explainer edited to communicate whey protein information clearly and keep viewers engaged.',
  'Created a dynamic short-form video for a client, designed to capture attention quickly and highlight their services in an engaging way. This edit uses talking-head footage, sharp cuts, energetic transitions and well-timed visuals to keep the content moving while presenting whey protein information.',
  null, null,
  'Muchera Origin client short-form video editing project cover',
  null, null, null, null, null,
  30, false, true
)
on conflict (slug) do nothing;
