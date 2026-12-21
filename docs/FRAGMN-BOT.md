# CruxNoir Discord Bot

Монгол хэлтэй CruxNoir community нэмэлтүүд. Одоогийн TitanBot модуль, database, interaction loader болон command routing-ийг хэвээр ашиглана.

## Шинэ slash командууд
- `/cruxnoir info` — community танилцуулга
- `/cruxnoir server` — серверийн мэдээлэл
- `/cruxnoir member [user]` — гишүүний мэдээлэл, role, нэгдсэн огноо
- `/cruxnoir staff purge amount`, `/cruxnoir staff slowmode seconds`, `/cruxnoir staff lock`, `/cruxnoir staff unlock` — staff сувгийн хэрэгслүүд
- `/cruxnoir staff role-add`, `/cruxnoir staff role-remove`, `/cruxnoir staff record`, `/cruxnoir staff records` — staff role болон бүртгэл
- `/cruxnoir vip plans`, `/cruxnoir vip buy`, `/cruxnoir vip status` — QPay VIP багц, худалдан авалт, төлөв

Staff командууд Discord-ийн Manage Messages, Manage Channels болон Manage Roles эрхээр дэд командаас хамааран хамгаалагдсан. Purge нь Discord-ийн 14 хоногийн bulk-delete хязгаарыг дагана.

## Нэмэлт environment тохиргоо
```env
CRUXNOIR_NAME=CruxNoir
CRUXNOIR_TAGLINE=Монголын gaming & esports community
CRUXNOIR_INVITE_URL=https://discord.gg/cruxnoir
CRUXNOIR_WEBSITE_URL=
CRUXNOIR_COLOR=#E53935
CRUXNOIR_TIMEZONE=Asia/Ulaanbaatar
```

Токен, database нууц үг, webhook URL-ийг repository-д бүү commit хий.

## Ажиллуулах
1. Hosting environment-д DISCORD_TOKEN болон CLIENT_ID тохируул.
2. Bot role-ийн hierarchy болон channel permission-ийг шалга.
3. Bot-оо restart/deploy хий. Existing command loader шинэ CruxNoir command файлуудыг автоматаар ачаална.
4. Discord дээр slash command бүртгэгдсэний дараа дээрх командуудыг турш.

## Existing feature-үүд
Ticket, moderation, logging, welcome, verification, leveling, giveaway, economy, music, server stats зэрэг TitanBot системийг солихгүй, дахин эхлүүлэхгүй.


## Түр идэвхгүй Slash Command ангиллууд

Discord-ийн global slash command жагсаалтыг цөөлөх зорилгоор дараах ангиллын командуудыг loader-оос түр хассан:
- Birthday
- Leveling
- Economy
- Fun
- JoinToCreate
- Music

Эдгээрийн command файлууд, service, event болон database өгөгдлийг устгаагүй. Зөвхөн slash command-уудыг Discord-д бүртгүүлэхгүй. Дахин идэвхжүүлэхдээ `src/handlers/loaders/commandLoader.js` доторх `DISABLED_COMMAND_CATEGORIES` жагсаалтаас тухайн ангиллыг хасна.
