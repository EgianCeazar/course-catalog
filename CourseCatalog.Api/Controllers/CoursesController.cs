using CourseCatalog.Api.Data;
using CourseCatalog.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CourseCatalog.Api.Controllers;

[ApiController]
[Route("api/courses")]
public class CoursesController(AppDbContext db) : ControllerBase
{
    // GET /api/courses
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Course>>> GetAll() =>
        await db.Courses.AsNoTracking().OrderBy(c => c.Id).ToListAsync();

    // GET /api/courses/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<Course>> GetById(int id)
    {
        var course = await db.Courses.FindAsync(id);
        return course is null ? NotFound(new { message = $"Course {id} not found." }) : course;
    }

    // POST /api/courses
    [HttpPost]
    public async Task<ActionResult<Course>> Create(Course course)
    {
        course.Id = 0; // ignore any client-supplied id
        course.Title = course.Title.Trim();
        db.Courses.Add(course);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = course.Id }, course);
    }

    // PUT /api/courses/5
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, Course input)
    {
        if (input.Id != 0 && input.Id != id)
            return BadRequest(new { message = "Route id and body id do not match." });

        var course = await db.Courses.FindAsync(id);
        if (course is null) return NotFound(new { message = $"Course {id} not found." });

        course.Title = input.Title.Trim();
        course.Description = input.Description;
        await db.SaveChangesAsync();
        return NoContent();
    }

    // DELETE /api/courses/5
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var course = await db.Courses.FindAsync(id);
        if (course is null) return NotFound(new { message = $"Course {id} not found." });

        db.Courses.Remove(course);
        await db.SaveChangesAsync();
        return NoContent();
    }
}
