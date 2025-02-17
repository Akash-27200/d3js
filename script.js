// Chart dimensions and configuration
const chartConfig = {
    width: 550,
    height: 400,
    margin: { top: 20, right: 20, bottom: 60, left: 60 }
};

// State management
let data = [];
let selectedCountries = [];

// Initialize tooltips
const tooltip = d3.select('body')
    .append('div')
    .attr('class', 'chart-tooltip')
    .style('opacity', 0);

// Fetch and process data
async function fetchData() {
    try {
        const response = await fetch('https://disease.sh/v3/covid-19/countries');
        const rawData = await response.json();
        
        data = rawData
            .map(item => ({
                country: item.country,
                cases: item.cases,
                deaths: item.deaths,
                recovered: item.recovered,
                active: item.active,
                population: item.population
            }))
            .sort((a, b) => b.cases - a.cases)
            .slice(0, 10);

        selectedCountries = data.map(d => d.country);
        
        initializeFilters();
        updateCharts();
        document.getElementById('loading').style.display = 'none';
    } catch (error) {
        console.error('Error fetching data:', error);
        document.getElementById('loading').innerHTML = 'Error loading data. Please try again later.';
    }
}

// Initialize country filters
function initializeFilters() {
    const filtersContainer = document.getElementById('country-filters');
    
    data.forEach(item => {
        const button = document.createElement('button');
        button.className = 'country-button selected';
        button.textContent = item.country;
        button.onclick = () => toggleCountry(item.country);
        filtersContainer.appendChild(button);
    });
}

// Toggle country selection
function toggleCountry(country) {
    const index = selectedCountries.indexOf(country);
    if (index === -1) {
        selectedCountries.push(country);
    } else {
        selectedCountries = selectedCountries.filter(c => c !== country);
    }

    // Update button styles
    document.querySelectorAll('.country-button').forEach(button => {
        if (button.textContent === country) {
            button.classList.toggle('selected');
        }
    });

    updateCharts();
}

// Update all charts
function updateCharts() {
    const filteredData = data.filter(d => selectedCountries.includes(d.country));
    createBarChart(filteredData);
    createPieChart(filteredData);
    createLineChart(filteredData);
}

// Create bar chart
function createBarChart(data) {
    const { width, height, margin } = chartConfig;
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // Clear previous chart
    d3.select('#bar-chart').html('');

    const svg = d3.select('#bar-chart')
        .append('svg')
        .attr('width', width)
        .attr('height', height);

    const g = svg.append('g')
        .attr('transform', `translate(${margin.left},${margin.top})`);

    const x = d3.scaleBand()
        .domain(data.map(d => d.country))
        .range([0, innerWidth])
        .padding(0.1);

    const y = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.cases)])
        .range([innerHeight, 0]);

    // Add bars with animation
    g.selectAll('rect')
        .data(data)
        .enter()
        .append('rect')
        .attr('x', d => x(d.country))
        .attr('width', x.bandwidth())
        .attr('y', innerHeight)
        .attr('height', 0)
        .attr('fill', '#3b82f6')
        .transition()
        .duration(1000)
        .attr('y', d => y(d.cases))
        .attr('height', d => innerHeight - y(d.cases));

    // Add axes
    g.append('g')
        .attr('transform', `translate(0,${innerHeight})`)
        .call(d3.axisBottom(x))
        .selectAll('text')
        .attr('transform', 'rotate(-45)')
        .style('text-anchor', 'end');

    g.append('g')
        .call(d3.axisLeft(y).ticks(5).tickFormat(d3.format('.2s')));

    // Add labels
    g.append('text')
        .attr('class', 'axis-label')
        .attr('x', innerWidth / 2)
        .attr('y', innerHeight + margin.bottom - 5)
        .style('text-anchor', 'middle')
        .text('Countries');

    g.append('text')
        .attr('class', 'axis-label')
        .attr('transform', 'rotate(-90)')
        .attr('x', -innerHeight / 2)
        .attr('y', -margin.left + 15)
        .style('text-anchor', 'middle')
        .text('Total Cases');
}

// Create pie chart
function createPieChart(data) {
    const { width, height } = chartConfig;
    const radius = Math.min(width, height) / 2 - 40;

    // Clear previous chart
    d3.select('#pie-chart').html('');

    const svg = d3.select('#pie-chart')
        .append('svg')
        .attr('width', width)
        .attr('height', height)
        .append('g')
        .attr('transform', `translate(${width / 2},${height / 2})`);

    const color = d3.scaleOrdinal(d3.schemeCategory10);

    const pie = d3.pie()
        .value(d => d.active)
        .sort(null);

    const arc = d3.arc()
        .innerRadius(radius * 0.5)
        .outerRadius(radius * 0.8);

    // Add slices with animation
    const path = svg.selectAll('path')
        .data(pie(data))
        .enter()
        .append('path')
        .attr('d', arc)
        .attr('fill', (d, i) => color(i))
        .attr('stroke', 'white')
        .style('stroke-width', '2px');

    // Add labels
    svg.selectAll('text')
        .data(pie(data))
        .enter()
        .append('text')
        .attr('transform', d => `translate(${arc.centroid(d)})`)
        .attr('dy', '.35em')
        .style('text-anchor', 'middle')
        .style('fill', 'white')
        .style('font-size', '12px')
        .text(d => d.data.country);

    // Add hover effects
    path.on('mouseover', function(event, d) {
        d3.select(this)
            .transition()
            .duration(200)
            .attr('transform', 'scale(1.05)');

        tooltip.transition()
            .duration(200)
            .style('opacity', .9);
        
        tooltip.html(`${d.data.country}<br/>Active Cases: ${d3.format(',')(d.data.active)}`)
            .style('left', (event.pageX + 10) + 'px')
            .style('top', (event.pageY - 28) + 'px');
    })
    .on('mouseout', function() {
        d3.select(this)
            .transition()
            .duration(200)
            .attr('transform', 'scale(1)');

        tooltip.transition()
            .duration(500)
            .style('opacity', 0);
    });
}

// Create line chart
function createLineChart(data) {
    const { width, height, margin } = chartConfig;
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // Clear previous chart
    d3.select('#line-chart').html('');

    const svg = d3.select('#line-chart')
        .append('svg')
        .attr('width', width)
        .attr('height', height);

    const g = svg.append('g')
        .attr('transform', `translate(${margin.left},${margin.top})`);

    const x = d3.scalePoint()
        .domain(data.map(d => d.country))
        .range([0, innerWidth]);

    const y = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.deaths)])
        .range([innerHeight, 0]);

    // Create line generator
    const line = d3.line()
        .x(d => x(d.country))
        .y(d => y(d.deaths));

    // Add line with animation
    const path = g.append('path')
        .datum(data)
        .attr('fill', 'none')
        .attr('stroke', '#ef4444')
        .attr('stroke-width', 2)
        .attr('d', line);

    const pathLength = path.node().getTotalLength();

    path.attr('stroke-dasharray', pathLength)
        .attr('stroke-dashoffset', pathLength)
        .transition()
        .duration(2000)
        .attr('stroke-dashoffset', 0);

    // Add dots
    g.selectAll('circle')
        .data(data)
        .enter()
        .append('circle')
        .attr('cx', d => x(d.country))
        .attr('cy', d => y(d.deaths))
        .attr('r', 4)
        .attr('fill', '#ef4444')
        .style('opacity', 0)
        .transition()
        .delay((d, i) => i * 100)
        .style('opacity', 1);

    // Add axes
    g.append('g')
        .attr('transform', `translate(0,${innerHeight})`)
        .call(d3.axisBottom(x))
        .selectAll('text')
        .attr('transform', 'rotate(-45)')
        .style('text-anchor', 'end');

    g.append('g')
        .call(d3.axisLeft(y).ticks(5).tickFormat(d3.format('.2s')));

    // Add labels
    g.append('text')
        .attr('class', 'axis-label')
        .attr('x', innerWidth / 2)
        .attr('y', innerHeight + margin.bottom - 5)
        .style('text-anchor', 'middle')
        .text('Countries');

    g.append('text')
        .attr('class', 'axis-label')
        .attr('transform', 'rotate(-90)')
        .attr('x', -innerHeight / 2)
        .attr('y', -margin.left + 15)
        .style('text-anchor', 'middle')
        .text('Total Deaths');

    // Add hover effects
    g.selectAll('circle')
        .on('mouseover', function(event, d) {
            d3.select(this)
                .transition()
                .duration(200)
                .attr('r', 6);

            tooltip.transition()
                .duration(200)
                .style('opacity', .9);
            
            tooltip.html(`${d.country}<br/>Deaths: ${d3.format(',')(d.deaths)}`)
                .style('left', (event.pageX + 10) + 'px')
                .style('top', (event.pageY - 28) + 'px');
        })
        .on('mouseout', function() {
            d3.select(this)
                .transition()
                .duration(200)
                .attr('r', 4);

            tooltip.transition()
                .duration(500)
                .style('opacity', 0);
        });
}

// Initialize the dashboard
fetchData();