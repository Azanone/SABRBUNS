// =====================================================================
//  PICQER SUITE · TEAMS (who may use what)
//  Edit here on GitHub and commit. Every PC has it within ~10 min.
//  Easiest: Shift+8 -> Teams -> Copy config -> paste over this whole file.
//
//  users : Picqer user ids, or a full name in "quotes" (developers Picqer)
//          someone in 2 teams -> the first team counts
//  allow : "*" = everything, or a list of:
//          settings comboBatcher comboAlert replenish shipErr addrFix
//          banner batchOpt zap dayson unpick pickStats leaderboard
//          autoNext cardColor colors pickAll truePickAll bulkSingles
//          skins chat beCounter shiftTools
//  leftovers: everyone who is in no team
// =====================================================================
window.PQ_TEAMS = {
  "teams": [
    {
      "name": "Shift leaders",
      "allow": "*",
      "users": [
        32247, // Ahmad Saber
        "Ahmad Saber",
        22610, // Jari Bezemer
        37129, // Steyn Rombout
        39213, // Ali Al- Turaim
        20815, // Finn Rietveld
        21134, // Kian de Winter
        32651, // Egehan Akali
        36510 // Sedat Ozbasi
      ]
    },
    {
      "name": "a",
      "allow": ["settings", "comboAlert", "replenish", "addrFix", "zap", "unpick", "leaderboard", "autoNext", "truePickAll", "bulkSingles", "skins"],
      "users": [
        32602, // Emir Seme
        28469, // Dani Scheers
        34369, // Efe Yildrim
        42037, // Dardan Ujkani
        38669, // Ilayda Kafa
        33116, // Mohamad Alamirat
        33562, // Abdullah Salem
        33243, // Pawel Struzynski
        39033, // Rezzan Mert
        36789, // Denis Tuchiu
        41367, // Boran Cimen
        18091, // Jacob Teffra
        37110, // Tobias Vaartmans
        41461, // Robin Van Ringelestijn
        34941, // Mahmoud Mardaghani
        39278 // Altan Özturk
      ]
    },
    {
      "name": "shiftlead",
      "allow": ["settings", "comboBatcher", "comboAlert", "replenish", "batchOpt", "zap", "dayson", "unpick", "leaderboard", "autoNext", "pickAll", "bulkSingles", "skins", "beCounter", "shiftTools"],
      "users": [
        35714, // Jokke Jacobs
        18089, // Rodney Huijgen
        23384, // Joshua van der Meer
        32254, // Stijn Laurijssens
        17545, // Sid Rietveld
        17155, // Najib El-Yakoubi
        17157, // Thijs van der Wel
        37421, // Burhan Dagdeviren
        42368 // Sharlton Matwirjo
      ]
    },
    {
      "name": "TS",
      "allow": ["comboAlert", "replenish", "batchOpt", "zap", "dayson", "unpick", "leaderboard", "bulkSingles", "skins"],
      "users": [
        34266, // Ruben Groeneweg
        36791 // Luke De Rover
      ]
    }
  ],
  "leftovers": { "allow": ["comboAlert", "leaderboard", "bulkSingles", "skins"] }
};
