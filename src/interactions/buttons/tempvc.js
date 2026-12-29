import { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, MessageFlags } from 'discord.js';
import { getTemporaryChannelInfo, getJoinToCreateConfig, saveJoinToCreateConfig } from '../../utils/database.js';
import { buildTempVoicePanel } from '../../utils/tempVoicePanel.js';

export default {
  name: 'tempvc',
  async execute(interaction, client, args) {
    const [action, channelId] = args;
    const channel = await interaction.guild.channels.fetch(channelId).catch(() => null);
    if (!channel || !channel.isVoiceBased()) {
      return interaction.reply({ content: '❌ Voice суваг олдсонгүй.', flags: MessageFlags.Ephemeral });
    }
    const info = await getTemporaryChannelInfo(client, interaction.guildId, channelId);
    if (!info) return interaction.reply({ content: '❌ Энэ түр voice суваг биш байна.', flags: MessageFlags.Ephemeral });
    if (info.ownerId !== interaction.user.id) {
      return interaction.reply({ content: '❌ Зөвхөн сувгийн эзэн удирдах боломжтой.', flags: MessageFlags.Ephemeral });
    }

    if (action === 'rename' || action === 'limit' || action === 'status' || action === 'bitrate' || action === 'kick' || action === 'add') {
      const modal = new ModalBuilder()
        .setCustomId(`tempvc_modal:${action}:${channelId}`)
        .setTitle(action === 'rename' ? 'Voice нэр солих' : action === 'limit' ? 'Хүний тоо тохируулах' : action === 'status' ? 'Voice төлөв тохируулах' : action === 'bitrate' ? 'Bitrate тохируулах' : action === 'add' ? 'Хүн оруулах' : 'Хүн гаргах');
      const input = new TextInputBuilder()
        .setCustomId('value')
        .setLabel(action === 'rename' ? 'Шинэ сувгийн нэр' : action === 'limit' ? 'Хүний тоо (0 = хязгааргүй)' : action === 'status' ? 'Төлөв (арилгах бол хоосон)' : action === 'bitrate' ? 'Bitrate kbps (8–384)' : action === 'add' ? 'Оруулах хүний ID' : 'Гаргах хүний ID')
        .setStyle(TextInputStyle.Short)
        .setRequired(action !== 'status')
        .setMaxLength(action === 'rename' ? 90 : action === 'status' ? 100 : 25);
      modal.addComponents(new ActionRowBuilder().addComponents(input));
      return interaction.showModal(modal);
    }

    if (action === 'lock') await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { Connect: false });
    else if (action === 'unlock') await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { Connect: true });
    else if (action === 'hide') await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { ViewChannel: false });
    else if (action === 'show') await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { ViewChannel: true });
    else if (action === 'nsfw') await channel.edit({ nsfw: !channel.nsfw });
    else if (action === 'transfer') {
      const next = channel.members.filter(member => member.id !== interaction.user.id).first();
      if (!next) return interaction.reply({ content: '❌ Эзэмшлийг шилжүүлэх өөр хүн энэ voice-д алга байна.', flags: MessageFlags.Ephemeral });
      const config = await getJoinToCreateConfig(client, interaction.guildId);
      config.temporaryChannels[channelId].ownerId = next.id;
      await saveJoinToCreateConfig(client, interaction.guildId, config);
      await channel.permissionOverwrites.edit(next.id, { ViewChannel: true, Connect: true, Speak: true, MoveMembers: true });
      if (info.controlMessageId) {
        const panelMessage = await channel.messages.fetch(info.controlMessageId).catch(() => null);
        if (panelMessage) await panelMessage.edit(buildTempVoicePanel(channel, next.id)).catch(() => {});
      }
      await interaction.reply({ content: `👑 Эзэмшигчийг <@${next.id}> болголоо.`, flags: MessageFlags.Ephemeral });
      return;
    } else {
      return interaction.reply({ content: 'Энэ үйлдэл дэмжигдэхгүй байна.', flags: MessageFlags.Ephemeral });
    }

    const msgId = info.controlMessageId;
    if (msgId) {
      const message = await channel.messages.fetch(msgId).catch(() => null);
      if (message) await message.edit(buildTempVoicePanel(channel, info.ownerId)).catch(() => {});
    }
    return interaction.reply({ content: '✅ Voice тохиргоо шинэчлэгдлээ.', flags: MessageFlags.Ephemeral });
  }
};

