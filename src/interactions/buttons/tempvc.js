import { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, MessageFlags } from 'discord.js';
import { getTemporaryChannelInfo, getJoinToCreateConfig, saveJoinToCreateConfig } from '../../utils/database.js';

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

    if (action === 'rename' || action === 'limit' || action === 'kick' || action === 'add') {
      const modal = new ModalBuilder()
        .setCustomId(`tempvc_modal:${action}:${channelId}`)
        .setTitle(action === 'rename' ? 'Voice нэр солих' : action === 'limit' ? 'Хүний тоо тохируулах' : action === 'add' ? 'Хүн оруулах' : 'Хүн гаргах');
      const input = new TextInputBuilder()
        .setCustomId('value')
        .setLabel(action === 'rename' ? 'Шинэ сувгийн нэр' : action === 'limit' ? 'Хүний тоо (0 = хязгааргүй)' : action === 'add' ? 'Оруулах хүний ID' : 'Гаргах хүний ID')
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(action === 'rename' ? 90 : 25);
      modal.addComponents(new ActionRowBuilder().addComponents(input));
      return interaction.showModal(modal);
    }

    if (action === 'lock') await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { Connect: false });
    else if (action === 'unlock') await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { Connect: true });
    else if (action === 'hide') await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { ViewChannel: false });
    else if (action === 'show') await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { ViewChannel: true });
    else if (action === 'transfer') {
      const next = channel.members.filter(member => member.id !== interaction.user.id).first();
      if (!next) return interaction.reply({ content: '❌ Эзэмшлийг шилжүүлэх өөр хүн энэ voice-д алга байна.', flags: MessageFlags.Ephemeral });
      const config = await getJoinToCreateConfig(client, interaction.guildId);
      config.temporaryChannels[channelId].ownerId = next.id;
      await saveJoinToCreateConfig(client, interaction.guildId, config);
      await channel.permissionOverwrites.edit(next.id, { Connect: true, Speak: true, MoveMembers: true });
      await interaction.reply({ content: `👑 Эзэмшигчийг <@${next.id}> болголоо.`, flags: MessageFlags.Ephemeral });
      return;
    } else {
      return interaction.reply({ content: 'Энэ үйлдэл дэмжигдэхгүй байна.', flags: MessageFlags.Ephemeral });
    }

    const msgId = info.controlMessageId;
    if (msgId) {
      const message = await channel.messages.fetch(msgId).catch(() => null);
      const embed = message?.embeds?.[0];
      if (message && embed) {
        const { EmbedBuilder } = await import('discord.js');
        const updated = EmbedBuilder.from(embed).setDescription(
          `Эзэн: <@${info.ownerId}>\\n\\n${action === 'lock' ? '🔒 Түгжээтэй' : action === 'unlock' ? '🔓 Нээлттэй' : '🔓 Төлөв шинэчлэгдлээ'} · ${action === 'hide' ? '🙈 Нуугдсан' : action === 'show' ? '👁️ Харагдана' : '👁️ Төлөв хэвээр'} · 👥 ${channel.userLimit || 'Хязгааргүй'}`
        );
        await message.edit({ embeds: [updated] }).catch(() => {});
      }
    }
    return interaction.reply({ content: '✅ Voice тохиргоо шинэчлэгдлээ.', flags: MessageFlags.Ephemeral });
  }
};