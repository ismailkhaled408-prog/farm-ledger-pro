# Architecture decisions

- Use `/poultry` and `/meds` route prefixes with a `section` discriminator on shared financial tables so one reusable interface cannot mix module data.