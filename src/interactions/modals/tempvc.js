import { MessageFlags } from 'discord.js';
import { getTemporaryChannelInfo } from '../../utils/database.js';

export default {
  name: 'tempvc_modal',
  async execute(interaction, client, args) {
    const [action, channelId] = args;
    const channel = await interaction.guild.channels.fetch(channelId).catch(() => null);
    const info = await getTemporaryChannelInfo(client, interaction.guildId, channelId);
    if (!channel || !info) return interaction.reply({ content: '❌ Voice суваг олдсонгүй.', flags: MessageFlags.Ephemeral });
    if (info.ownerId !== interaction.user.id) return interaction.reply({ content: '❌ Зөвхөн эзэн энэ үйлдлийг хийх боломжтой.', flags: MessageFlags.Ephemeral });
    const value = interaction.fields.getTextInputValue('value').trim();

    if (action === 'rename') {
      const name = value.replace(/[\\r\\n\\t]/g, ' ').replace(/\\s+/g, ' ').slice(0, 100);
      if (!name) return interaction.reply({ content: '❌ Нэр хоосон байж болохгүй.', flags: MessageFlags.Ephemeral });
      await channel.setName(name);
    } else if (action === 'limit') {
      const limit = Number(value);
      if (!Number.isInteger(limit) || limit < 0 || limit > 99) return interaction.reply({ content: '❌ 0–99 хооронд тоо оруулна уу.', flags: MessageFlags.Ephemeral });
      await channel.setUserLimit(limit);
    } else if (action === 'add') {
      const targetId = value.replace(/[<@!>]/g, '');
      const member = await interaction.guild.members.fetch(targetId).catch(() => null);
      if (!member) return interaction.reply({ content: '❌ Гишүүн олдсонгүй.', flags: MessageFlags.Ephemeral });
      await channel.permissionOverwrites.edit(member.id, { ViewChannel: true, Connect: true, Speak: true });
    } else if (action === 'kick') {
      const targetId = value.replace(/[<@!>]/g, '');
      const member = await interaction.guild.members.fetch(targetId).catch(() => null);
      if (!member || member.voice.channelId !== channelId) return interaction.reply({ content: '❌ Тухайн хүн энэ voice-д байхгүй байна.', flags: MessageFlags.Ephemeral });
      await member.voice.disconnect('Removed by temporary voice channel owner');
    }
    return interaction.reply({ content: '✅ Амжилттай шинэчлэгдлээ.', flags: MessageFlags.Ephemeral });
  }
};