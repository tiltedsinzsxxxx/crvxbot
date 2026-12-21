import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { cruxnoirConfig } from '../../config/fragmn.js';

function buildWebsiteEmbed() {
  return new EmbedBuilder()
    .setColor(cruxnoirConfig.accentColor)
    .setTitle('🌐 CruxNoir')
    .setDescription('CruxNoir community-ийн танилцуулга. Вебсайт болон invite холбоосууд шинэчлэгдэж байна.')
    .setFooter({ text: 'CruxNoir' })
    .setTimestamp();
}

export default {
  data: new SlashCommandBuilder()
    .setName('website')
    .setDescription('CruxNoir community-ийн танилцуулга'),

  async prefixExecute(interaction) {
    return interaction.reply({
      embeds: [buildWebsiteEmbed()],
      allowedMentions: { parse: [] },
    });
  },

  async execute(interaction) {
    if (!interaction.inGuild()) {
      return interaction.reply({
        content: 'Энэ командыг CruxNoir Discord серверт ашиглана уу.',
        ephemeral: true,
      });
    }

    return interaction.reply({
      embeds: [buildWebsiteEmbed()],
      allowedMentions: { parse: [] },
    });
  },
};
