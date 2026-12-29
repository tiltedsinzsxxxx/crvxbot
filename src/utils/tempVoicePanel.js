import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';

export function buildTempVoicePanel(channel, ownerId) {
  const embed = new EmbedBuilder()
    .setColor('#D71920')
    .setTitle('🔊 Your voice channel')
    .setDescription(`Manage 🔊 **${channel.name}** below. Only you (<@${ownerId}>, the channel owner) can use these controls.`)
    .addFields(
      { name: 'Төлөв', value: channel.status || 'Төлөв тохируулаагүй', inline: true },
      { name: 'Хязгаар', value: channel.userLimit ? `${channel.userLimit} хүн` : 'Хязгааргүй', inline: true },
      { name: 'Bitrate', value: `${Math.round(channel.bitrate / 1000)} kbps`, inline: true },
      { name: 'NSFW', value: channel.nsfw ? 'Асаалттай' : 'Унтраалттай', inline: true },
    );

  const row1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`tempvc:rename:${channel.id}`).setLabel('Name').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId(`tempvc:limit:${channel.id}`).setLabel('Limit').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId(`tempvc:status:${channel.id}`).setLabel('Status').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId(`tempvc:bitrate:${channel.id}`).setLabel('Bitrate').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId(`tempvc:nsfw:${channel.id}`).setLabel('NSFW').setStyle(channel.nsfw ? ButtonStyle.Danger : ButtonStyle.Secondary),
  );
  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`tempvc:lock:${channel.id}`).setLabel('🔒 Lock').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId(`tempvc:unlock:${channel.id}`).setLabel('🔓 Unlock').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId(`tempvc:hide:${channel.id}`).setLabel('👻 Ghost').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`tempvc:show:${channel.id}`).setLabel('🙈 UnGhost').setStyle(ButtonStyle.Secondary),
  );

  return { embeds: [embed], components: [row1, row2], allowedMentions: { parse: [] } };
}

