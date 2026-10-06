

document.addEventListener("DOMContentLoaded", function () {

    const grid = document.getElementById("slotGrid");
    const message = document.getElementById("nexvaultMessage");
    const toggle = document.getElementById("themeToggle");
    const root = document.documentElement;


    // =================================================
    // CREATE SLOT MAP
    // =================================================

    if (grid) {

        const layout = [
            2, 1, 0, 2, 1, 0, 1, 0, 2, 1, 1, 0,
            1, 0, 2, 1, 0, 2, 1, 1, 0, 1, 0, 2,
            0, 1, 2, 1, 1, 0, 2, 1, 0, 1, 0, 0,
            2, 1, 0, 0, 2, 1, 0, 1, 0, 2, 1, 0
        ];

        const classes = [
            "",
            "g",
            "o"
        ];

        grid.innerHTML = "";

        // Create all 48 slots
        layout.forEach(function (value) {

            const slot = document.createElement("span");

            if (classes[value]) {
                slot.classList.add(classes[value]);
            }

            grid.appendChild(slot);

        });


        // =================================================
        // GET ALL SLOTS
        // =================================================

        const slots = Array.from(
            grid.querySelectorAll("span")
        );


        // =================================================
        // INTRO ANIMATION
        // =================================================

        /*
            48 boxes
            12 boxes per row

            ROW 1 → LEFT TO RIGHT
            ROW 2 → LEFT TO RIGHT
            ROW 3 → LEFT TO RIGHT
            ROW 4 → LEFT TO RIGHT
        */

        const startDelay = 700;

        // Time between each box
        const blockDelay = 65;


        setTimeout(function () {

            slots.forEach(function (slot, index) {

                setTimeout(function () {

                    // This class is handled by CSS
                    slot.classList.add("box-hide");

                }, index * blockDelay);

            });



});
