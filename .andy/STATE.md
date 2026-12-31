# What is in this build

main: d06413cf6

#1541 fa29bf5a9 Take the heights of buildings in 96 places from a satellite, where they were guesses
#1386 de4830a0e Fill in the blocks around Dolores Park, with Mission High School, Mission Dolores and the Light House
    places/us/san-francisco/scene.json: both changed hills.steps, so the later one counts
    places/us/san-francisco/scene.json: both changed hills.fine.squares, so the later one counts
    places/us/san-francisco/scene.json: both changed hills.fine.steps, so the later one counts
    places/us/san-francisco/scene.json: took out the plain blocks under 3D models: r3829019
#1703 d81d7aa9b Give Twin Peaks its real hills, level roads and wild grass
    places/us/san-francisco/scene.json: both changed hills.steps, so the later one counts
    places/us/san-francisco/scene.json: both changed hills.fine.squares, so the later one counts
    places/us/san-francisco/scene.json: both changed hills.fine.steps, so the later one counts
#1664 03a893671 Add container ports to 23 places and make docks lighter
#1517 378e0f252 Give Lisbon's bridge its cables, and take the posts under the tracks of seven bridges out of the rivers
#1654 02611df32 Draw the tiled walls around Seoul's old palaces
#1655 454637942 Give London and Düsseldorf surveyed building heights
#1656 8a95cc36c Pick house styles by year built in New York and five more cities, and show the year
#1662 426413bd9 Show what each kind of shop sells behind its window
#1663 27093c457 Pave sidewalks the way each city does
#1700 ecc35dae8 Show a change on the metrics page after every daily round
#1704 22d557cc6 Take street names off 14 buildings beside paved streets
#1708 bc171abbe Lay streets level along hillsides and draw their bends round, in every place
#1709 e55903162 Light the top of the Empire State Building, with its hourly sparkle
#1713 fc502ec54 Start new cities with the colors of their region
#1714 37cefd199 Show whole garages and front doors on hilly streets
#1726 85efd2208 Follow Chicago trains and bring CTA stations and railroad crossings to life
#1828 a4e1491b2 Show only what can be approved in the approvals queue, and send pull requests back one way
#1830 0568c9143 Stop asking Claude to look for private homes
#1831 2f102941f Draw houses whole where two maps meet
#1832 cea333115 Catch tour stops that lie under the ground
#1833 2d25a2705 Let trains go down into their tunnels, in every city
    places/de/cologne/rails.json: both changed places/de/cologne/rails.json, so the earlier one counts
    places/de/dusseldorf/rails.json: both changed places/de/dusseldorf/rails.json, so the earlier one counts
    places/jp/tokyo/rails.json: both changed places/jp/tokyo/rails.json, so the earlier one counts
    places/pt/lisbon/rails.json: both changed places/pt/lisbon/rails.json, so the earlier one counts
    places/us/camden/rails.json: both changed places/us/camden/rails.json, so the earlier one counts
    places/us/new-york/rails.json: both changed places/us/new-york/rails.json, so the earlier one counts
    places/us/philadelphia/rails.json: both changed places/us/philadelphia/rails.json, so the earlier one counts
#1834 9fa4db54b Keep people in view under arches and porches
#1835 1f8f2ff08 Try failed merge trains again faster, and check only new maps
#1836 9b556b25d Tell a town from the district around it
#1838 8b4197602 Make crowns leafy from the air, and plant the famous trees of 22 more places
#1841 a0d287178 Grow wild grass on Honolulu's hills
#1842 92833025f Find addresses in the search box
#1843 46841340b Draw the layers of Santorini's cliffs
#1844 0c4e69d3b Give the houses of Fira doors, windows and stone footings
#1847 710f91a0d Let ducks swim in the sea and hens fly around people
#1848 178b203b9 Show the far mountains on the skylines of 180 places
#1849 c35983a31 Add Santorini's stairs and stone walls
#1850 5f184e996 Name the changes that a merge train left behind
#1592 5ea0dff37 Show the houses that 53 more wide maps left out
#1417 6f28373b0 Add the time of year, with a badge for what is special in view

Left out:
#1851 Gather the view settings under one button: clashes in site/src/components/home.tsx
