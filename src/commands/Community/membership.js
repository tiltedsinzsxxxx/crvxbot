import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { cruxnoirConfig } from '../../config/fragmn.js';

function formatPrice(value) {
  return new Intl.NumberFormat('mn-MN').format(value) + '₮';
}

function buildMembershipEmbed() {
  const vipPrice = cruxnoirConfig.vipPackages.vip.price;

  return new EmbedBuilder()
    .setColor(cruxnoirConfig.accentColor)
    .setTitle('⚡ CruxNoir • ГИШҮҮНЧЛЭЛ')
    .setDescription(
      'CruxNoir community-ийн онцгой гишүүнчлэлийн багцуудтай танилцана уу.\n' +
      'Өөрийн зэрэглэлийг сонгон community-ийн нэг хэсэг болоорой.'
    )
    .addFields(
      {
        name: '💎 VIP — 1 САР',
        value: '**' + formatPrice(vipPrice) + '**\nQPay-аар худалдан авах боломжтой.',
        inline: false,
      },
      {
        name: '👑 EMPEROR',
        value: '**0₮-с эхлэх үнэ**\nДуудлага худалдаагаар санал болгоно.',
        inline: false,
      },
      {
        name: '🔥 BOSS',
        value: '**400,000₮-с эхлэх үнэ**\nДуудлага худалдаагаар санал болгоно.',
        inline: false,
      },
    )
    .addFields({
      name: '📩 Худалдан авах',
      value: 'VIP худалдан авах заавар авахын тулд staff-аас лавлана уу.\nEMPEROR болон BOSS-ийн дуудлага худалдааны мэдээллийг staff-аас авна уу.',
      inline: false,
    })
    .setFooter({ text: 'CruxNoir • Гишүүнчлэл' })
    .setTimestamp();
}

export default {
  data: new SlashCommandBuilder()
    .setName('membership')
    .setDescription('CruxNoir гишүүнчлэлийн багц болон үнийн мэдээллийг харуулна'),

  async execute(interaction) {
    if (!interaction.inGuild()) {
      return interaction.reply({
        content: 'Энэ командыг CruxNoir Discord серверт ашиглана уу.',
        ephemeral: true,
      });
    }

    return interaction.reply({
      embeds: [buildMembershipEmbed()],
      allowedMentions: { parse: [] },
    });
  },
};
